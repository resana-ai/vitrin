"""Work for a model that goes on without the page: progress, cancelling, doing it once, and limits."""

import asyncio
import uuid
from typing import Any

import anyio
import pytest
from api_doubles import JOB, FakeCore, agent_auth, auth, make_resume
from httpx import AsyncClient
from model_double import ScriptedModel
from vitrin_api import housekeeping, limits
from vitrin_api.services import jobs, tailoring

pytestmark = pytest.mark.integration

STORY = "I am Kaveh. I built payment services with Python at Asanyar from 2021."


def _tailor(master: dict[str, Any], **more: Any) -> dict[str, Any]:
    return {"id": str(uuid.uuid4()), "master_id": master["id"], "job_text": JOB, "job_title": "Backend", **more}


async def test_a_job_is_matched_in_the_background_once(
    api: AsyncClient, sessions: Any, model: ScriptedModel, sql: Any
) -> None:
    body = _tailor(await make_resume(api))
    first = await api.post("/v1/ai/tasks/tailor", json=body)
    assert (first.status_code, first.json()["status"]) == (202, "queued")
    assert (await api.post("/v1/ai/tasks/tailor", json=body)).json()["id"] == first.json()["id"]  # pressed twice
    assert (await api.get("/v1/tailorings")).json() == []
    assert await jobs.run_once(sessions, model)
    task = (await api.get(f"/v1/ai/tasks/{body['id']}")).json()
    assert (task["status"], task["result"]) == ("done", {"tailoring_id": body["id"]})
    assert (await api.get(f"/v1/tailorings/{body['id']}")).status_code == 200

    # its worker died after saving and before saying so
    sql("UPDATE ai_jobs SET status = 'running', seen_at = now() - interval '5 minutes'")
    assert await jobs.run_once(sessions, model)
    assert len((await api.get("/v1/tailorings")).json()) == 1
    assert not await jobs.run_once(sessions, model)


async def test_two_workers_never_take_the_same_work(api: AsyncClient, sessions: Any, model: ScriptedModel) -> None:
    master = await make_resume(api)
    for _ in range(2):
        assert (await api.post("/v1/ai/tasks/tailor", json=_tailor(master))).status_code == 202
    async with anyio.create_task_group() as tasks:
        for _ in range(4):
            tasks.start_soon(jobs.run_once, sessions, model)
    assert len((await api.get("/v1/tailorings")).json()) == 2


async def test_a_model_that_is_down_keeps_the_work_and_offers_the_rules(
    api: AsyncClient, sessions: Any, model: ScriptedModel
) -> None:
    body = _tailor(await make_resume(api), mode="balanced")
    path = f"/v1/ai/tasks/{body['id']}"
    await api.post("/v1/ai/tasks/tailor", json=body)
    assert (await api.post(f"{path}/again", json={})).status_code == 409  # it has not stopped
    await jobs.run_once(sessions, model)
    failed = (await api.get(path)).json()
    assert (failed["status"], failed["error"], failed["input"]["job_text"]) == ("failed", "AI_UNAVAILABLE", JOB)
    assert (await api.get("/v1/me/entitlements")).json()["usage"] == {"tailorings_per_month": 0}
    assert (await api.post(f"{path}/again", json={"without_model": True})).json()["status"] == "queued"
    await jobs.run_once(sessions, model)
    assert (await api.get(path)).json()["status"] == "done"


async def test_cancelled_work_stops(
    api: AsyncClient, sessions: Any, model: ScriptedModel, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(jobs, "BEAT", 0.05)
    started = anyio.Event()

    async def slow(messages: list[dict[str, str]], *, task: str) -> str:
        started.set()
        await anyio.sleep(30)
        return "{}"

    monkeypatch.setattr(model, "complete", slow)
    id_ = str(uuid.uuid4())
    await api.post("/v1/ai/tasks/story", json={"id": id_, "user_story": STORY, "language": "en"})
    with anyio.fail_after(10):
        async with anyio.create_task_group() as tasks:
            tasks.start_soon(jobs.run_once, sessions, model)
            await started.wait()
            running = (await api.get(f"/v1/ai/tasks/{id_}")).json()
            assert (running["status"], running["step"]) == ("running", "write")
            assert (await api.post(f"/v1/ai/tasks/{id_}/cancel")).json()["status"] == "cancelled"
    task = (await api.get(f"/v1/ai/tasks/{id_}")).json()
    assert (task["status"], task["result"], task["input"]["user_story"]) == ("cancelled", None, STORY)


async def test_a_pasted_text_is_read_afterwards(api: AsyncClient, sessions: Any, model: ScriptedModel) -> None:
    sent = {"kind": "text", "text": "I know Docker", "background": "true"}
    task = (await api.post("/v1/imports", data=sent)).json()
    assert task["status"] == "parsing"
    assert (await api.get("/v1/ai/tasks")).json() == []  # an import has its own page
    await jobs.run_once(sessions, model)
    assert (await api.get(f"/v1/imports/{task['id']}")).json()["status"] == "ready"


async def test_a_letter_can_be_written_by_hand(api: AsyncClient, model: ScriptedModel) -> None:
    resume = await make_resume(api)
    body = {"resume_id": resume["id"], "job": {"text": JOB, "title": "Backend"}, "text": "Dear team, I built it."}
    letter = await api.post("/v1/cover-letters", json=body)
    assert (letter.status_code, letter.json()["content"]) == (201, "Dear team, I built it.")
    assert model.asked == []


@pytest.mark.parametrize(
    ("answer", "error"),
    [
        ({"experience": [{}]}, "AI_UNAVAILABLE"),
        ({"experience": [{"company": "Fictional employer"}]}, "FACT_LOCK_FAILED"),
    ],
)
async def test_empty_story_result_stays_retryable_and_cannot_be_saved(
    api: AsyncClient, sessions: Any, model: ScriptedModel, answer: dict[str, Any], error: str,
) -> None:
    model.answers["structure"] = answer
    body = {"id": str(uuid.uuid4()), "user_story": STORY, "language": "en"}
    task = (await api.post("/v1/ai/tasks/story", json=body)).json()
    path = f"/v1/ai/tasks/{task['id']}"
    await jobs.run_once(sessions, model)
    stopped = (await api.get(path)).json()
    assert (stopped["status"], stopped["error"], stopped["result"]) == ("failed", error, None)
    assert stopped["input"]["user_story"] == STORY
    keep = {"title": "Reviewed story", "created_at": task["created_at"]}
    assert (await api.post(f"{path}/keep-story", json=keep)).status_code == 409
    assert (await api.get("/v1/resumes")).json() == []
    model.answers["structure"] = {"skills": ["Python"]}
    assert (await api.post(f"{path}/again", json={})).json()["status"] == "queued"
    await jobs.run_once(sessions, model)
    draft = (await api.get(path)).json()
    assert draft["status"] == "done"
    assert draft["result"]["content"]["skills"] == [{"name": {"en": "Python"}}]
    assert (await api.get("/v1/resumes")).json() == []


async def test_only_the_owner_can_keep_a_draft_once(api: AsyncClient, sessions: Any) -> None:
    body = {"id": str(uuid.uuid4()), "user_story": STORY, "language": "en"}
    task = (await api.post("/v1/ai/tasks/story", json=body)).json()
    path = f"/v1/ai/tasks/{task['id']}"
    keep = f"{path}/keep-story"
    requested = {"title": "A story", "created_at": task["created_at"]}
    assert (await api.post(keep, json=requested)).status_code == 409
    original = await make_resume(api)
    content = original["current_version"]["content"]
    async with sessions.begin() as session:
        row = await jobs.own(session, "usr_sara", uuid.UUID(task["id"]), lock=True)
        row.status, row.result = "done", {"content": content}
    for credentials, status in (
        (auth("usr_reza"), 404),
        (agent_auth(), 403),
        (auth(scope="vitrin.resumes:write"), 403),
        (auth(scope="vitrin.resumes:read"), 403),
    ):
        assert (await api.post(keep, json=requested, headers=credentials)).status_code == status
    stale = {**requested, "created_at": "2020-01-01T00:00:00Z"}
    assert (await api.post(keep, json=stale)).status_code == 409
    kept = await asyncio.gather(*(api.post(keep, json=requested) for _ in range(2)))
    assert sorted(r.status_code for r in kept) == [201, 404]
    assert (await api.get(path)).status_code == 404
    [created] = [r.json() for r in kept if r.status_code == 201]
    assert len((await api.get("/v1/resumes")).json()) == 2
    assert (await api.get(f"/v1/resumes/{created['id']}")).json()["current_version"]["content"] == content


async def test_manual_replacement_cannot_overwrite_an_active_or_retried_letter(
    api: AsyncClient, model: ScriptedModel
) -> None:
    resume = await make_resume(api)
    body = {"id": str(uuid.uuid4()), "resume_id": resume["id"], "job": {"text": JOB, "title": "Backend"}}
    task = (await api.post("/v1/ai/tasks/letter", json=body)).json()
    path = f"/v1/ai/tasks/{task['id']}"
    save = f"{path}/manual-letter"
    written = {"text": "I wrote this myself.", "created_at": task["created_at"]}
    await api.post(f"{path}/cancel")
    assert (await api.post(save, json=written, headers=auth("usr_reza"))).status_code == 404
    assert (await api.post(save, json=written, headers=agent_auth())).status_code == 403
    assert (await api.post(f"{path}/again", json={})).status_code == 200
    assert (await api.post(save, json=written)).status_code == 409
    await api.post(f"{path}/cancel")
    saved = await asyncio.gather(*(api.post(save, json=written) for _ in range(2)))
    assert sorted(r.status_code for r in saved) == [201, 404]
    [letter] = (await api.get("/v1/cover-letters")).json()
    assert (await api.get(f"/v1/cover-letters/{letter['id']}")).json()["content"] == written["text"]
    assert (await api.get(path)).status_code == 404
    assert model.asked == []


async def test_superseded_worker_cannot_publish_after_cancel_and_restart(
    api: AsyncClient, sessions: Any, model: ScriptedModel, monkeypatch: pytest.MonkeyPatch
) -> None:
    body = _tailor(await make_resume(api))
    await api.post("/v1/ai/tasks/tailor", json=body)
    path = f"/v1/ai/tasks/{body['id']}"
    first_entered = anyio.Event()
    release = anyio.Event()
    original = tailoring.tailor

    async def paused(*args: Any, **kwargs: Any) -> Any:
        first_entered.set()
        await release.wait()
        return await original(*args, **kwargs)

    monkeypatch.setattr(tailoring, "tailor", paused)
    monkeypatch.setattr(jobs, "BEAT", 60.0)
    with anyio.fail_after(15):
        async with anyio.create_task_group() as tasks:
            tasks.start_soon(jobs.run_once, sessions, model)
            await first_entered.wait()
            await api.post(f"{path}/cancel")
            await api.post(f"{path}/again", json={})
            newer = await jobs.claim(sessions)
            assert newer is not None
            assert newer.tries == 1
            release.set()
    assert (await api.get(path)).json()["status"] == "running"
    assert (await api.get("/v1/tailorings")).json() == []
    assert len((await api.get("/v1/resumes")).json()) == 1


async def test_work_belongs_to_one_person(api: AsyncClient) -> None:
    body = _tailor(await make_resume(api))
    await api.post("/v1/ai/tasks/tailor", json=body)
    stranger, path = auth("usr_reza"), f"/v1/ai/tasks/{body['id']}"
    assert (await api.get(path, headers=stranger)).status_code == 404
    assert (await api.post(f"{path}/cancel", headers=stranger)).status_code == 404
    assert (await api.delete(path, headers=stranger)).status_code == 404
    assert (await api.get("/v1/ai/tasks", headers=stranger)).json() == []
    assert (await api.post("/v1/ai/tasks/tailor", json=body, headers=stranger)).status_code == 409


async def test_work_that_keeps_breaking_is_given_up(
    api: AsyncClient, sessions: Any, model: ScriptedModel, sql: Any
) -> None:
    body = _tailor(await make_resume(api))
    await api.post("/v1/ai/tasks/tailor", json=body)
    sql("UPDATE ai_jobs SET status = 'running', tries = 3, seen_at = now() - interval '5 minutes'")
    await jobs.run_once(sessions, model)
    task = (await api.get(f"/v1/ai/tasks/{body['id']}")).json()
    assert (task["status"], task["error"]) == ("failed", "interrupted")


async def test_limits_are_counted_for_each_person(
    api: AsyncClient, sessions: Any, model: ScriptedModel, core: FakeCore, monkeypatch: pytest.MonkeyPatch, sql: Any
) -> None:
    master = await make_resume(api)
    for _ in range(3):
        assert (await api.post("/v1/ai/tasks/tailor", json=_tailor(master))).status_code == 202
    fourth = await api.post("/v1/ai/tasks/tailor", json=_tailor(master))
    assert (fourth.status_code, fourth.json()["code"]) == (429, "TOO_MANY_RUNNING")

    monkeypatch.setitem(limits.RULES, "ai", ((2, 86_400),))
    line = {"bullet_text": "Improved the service"}
    answers = [(await api.post("/v1/ai/rewrite", json=line, headers=auth("usr_reza"))).status_code for _ in range(3)]
    assert answers == [200, 200, 429]
    assert (await api.post("/v1/ai/rewrite", json=line, headers=auth("usr_mina"))).status_code == 200
    assert all("usr" not in key for (key,) in sql("SELECT key FROM rate_windows"))
    sql("UPDATE rate_windows SET ends_at = now() - interval '1 day'")
    assert (await housekeeping.run(sessions, model))["limits"] > 0


async def test_lists_come_in_pages(api: AsyncClient) -> None:
    for name in ("Go", "Rust", "Python"):
        await api.post("/v1/facts", json={"type": "skill", "payload": {"name": name}})
    pages = [(await api.get(f"/v1/facts?limit=2&offset={offset}")).json() for offset in (0, 2)]
    assert [[f["payload"]["name"] for f in page] for page in pages] == [["Go", "Rust"], ["Python"]]
    assert (await api.get("/v1/facts?limit=5000")).status_code == 422
