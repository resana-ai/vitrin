"""Jaryan, Masir and Jooya: a fake server stands at the network edge, everything in Vitrin is real."""

import json
import uuid
from typing import Any

import httpx
import pytest
from api_doubles import JOB, FakeCore, auth, make_resume
from httpx import AsyncClient
from model_double import ScriptedModel
from vitrin_api import consumer
from vitrin_api.services import partners

pytestmark = pytest.mark.integration
JOB_ID = "0b1f6f3e-6f5b-4d47-9a52-6f2d8f0c1a11"
SKILLS = {str(uuid.uuid4()): ("پایتون", "Python"), str(uuid.uuid4()): ("داکر", "Docker")}
PRODUCTS = {
    "items": [
        {"id": id_, "name": {"fa": id_, "en": id_}, "public_url": f"https://{id_}.test/"}
        for id_ in ("jaryan", "masir", "jooya", "tik")
    ]
}


class Others:
    def __init__(self) -> None:
        self.job: dict[str, Any] = {
            "id": JOB_ID,
            "title": "Backend engineer",
            "company": "Example Bank",
            "location_city": "Tehran",
            "description": JOB,
            "description_mode": "full",
            "skills": ["Python", "Kubernetes"],
            "status": "active",
        }
        self.up = True

    def __call__(self, request: httpx.Request) -> httpx.Response:
        assert "authorization" not in request.headers  # only what everyone may read
        if not self.up:
            return httpx.Response(502)
        path = request.url.path
        if path == f"/v1/jobs/{JOB_ID}" and request.url.host == "jaryan.internal":
            return httpx.Response(200, json=self.job)
        skill = path.split("/")[-2]
        if skill in SKILLS and request.url.host == "masir.internal":
            fa, en = SKILLS[skill]
            return httpx.Response(200, json={"skill_id": skill, "skill_name_fa": fa, "skill_name_en": en})
        return httpx.Response(404, json={})


@pytest.fixture
def others(monkeypatch: pytest.MonkeyPatch) -> Others:
    fake = Others()
    monkeypatch.setenv("JARYAN_API_URL", "https://jaryan.internal")
    monkeypatch.setenv("MASIR_API_URL", "https://masir.internal")
    monkeypatch.setattr(partners, "transport", httpx.MockTransport(fake))
    return fake


async def test_a_job_from_jaryan_is_compared(api: AsyncClient, others: Others, sql) -> None:
    shown = (await api.get(f"/v1/jobs/{JOB_ID}")).json()
    assert (shown["title"], shown["closed"], shown["summary_only"]) == ("Backend engineer", False, False)
    master = await make_resume(api)
    made = await api.post("/v1/ai/tailor", json={"master_id": master["id"], "jaryan_job_id": JOB_ID})
    assert made.status_code == 201, made.text
    body = made.json()
    assert (body["job_title"], body["company"], body["jaryan_job_id"]) == ("Backend engineer", "Example Bank", JOB_ID)
    assert "Python" in body["coverage"]["have"]
    await api.post("/v1/exports", json={"resume_id": body["variant_id"], "format": "txt"})
    event = json.loads(sql("SELECT payload FROM outbox_events WHERE event_type = 'vitrin.resume.exported'").scalar())
    assert event["data"]["tailored_for"] == {"source": "jaryan", "ref": JOB_ID}
    assert event["data"]["owner_id"] == "usr_sara"


async def test_jaryan_missing_down_or_not_connected(
    api: AsyncClient, others: Others, core: FakeCore, monkeypatch: pytest.MonkeyPatch
) -> None:
    core.replies["/products"] = (200, PRODUCTS)
    assert set((await api.get("/v1/partners")).json()) == {"jaryan", "masir", "jooya"}
    assert (await api.get("/v1/jobs/unknown")).status_code == 404
    assert (await api.get("/v1/jobs/..%2F..%2Fme")).status_code == 404
    others.up = False
    master = await make_resume(api)
    down = await api.post("/v1/ai/tailor", json={"master_id": master["id"], "jaryan_job_id": JOB_ID})
    assert (down.status_code, down.json()["code"]) == (503, "SOURCE_UNAVAILABLE")
    monkeypatch.delenv("JARYAN_API_URL")
    assert (await api.get(f"/v1/jobs/{JOB_ID}")).json()["code"] == "SOURCE_NOT_CONNECTED"
    assert set((await api.get("/v1/partners")).json()) == {"masir", "jooya"}


def _finished(milestone: str, id_: str) -> bytes:
    data = {
        "user_id": "usr_sara",
        "roadmap_id": str(uuid.uuid4()),
        "milestone_id": milestone,
        "skill_ids": list(SKILLS),
        "evidence_type": "self_check",
    }
    body = {"specversion": "1.0", "id": id_, "source": "masir", "type": "masir.milestone.completed", "data": data}
    return json.dumps({**body, "time": "2026-12-01T08:00:00Z"}).encode()


async def test_a_finished_step_becomes_facts_only_by_the_person(api: AsyncClient, others: Others, sessions) -> None:
    await api.post("/v1/facts", json={"type": "skill", "payload": {"name": "python"}})
    first, second = str(uuid.uuid4()), str(uuid.uuid4())
    assert await consumer.handle(sessions, _finished(first, "evt_1")) is True
    assert await consumer.handle(sessions, _finished(first, "evt_1")) is False
    assert await consumer.handle(sessions, _finished(first, "evt_2")) is True  # Masir said it twice
    await consumer.handle(sessions, _finished(second, "evt_3"))
    rows = (await api.get("/v1/milestones")).json()
    assert {r["milestone_id"] for r in rows} == {first, second}
    assert rows[0]["finished_at"].startswith("2026-12-01")
    assert [s["en"] for s in rows[0]["skills"]] == ["Python", "Docker"]
    assert len((await api.get("/v1/facts")).json()) == 1
    others.up = False
    assert (await api.get("/v1/milestones")).json()[0]["skills"] is None
    assert (await api.post(f"/v1/milestones/{rows[0]['id']}/facts")).status_code == 503
    others.up = True
    stranger = auth("usr_reza")
    assert (await api.post(f"/v1/milestones/{rows[0]['id']}/facts", headers=stranger)).status_code == 404
    assert (await api.post(f"/v1/milestones/{rows[0]['id']}/facts")).json() == {"added": 1}
    assert (await api.delete(f"/v1/milestones/{rows[1]['id']}")).status_code == 204
    assert (await api.get("/v1/milestones")).json() == []
    facts = (await api.get("/v1/facts")).json()
    assert {json.dumps(f["payload"], ensure_ascii=False) for f in facts} == {
        '{"name": "python"}',
        '{"name": {"en": "Docker", "fa": "داکر"}}',
    }


async def test_a_file_is_handed_to_jooya(api: AsyncClient, core: FakeCore, model: ScriptedModel) -> None:
    core.replies["/products/jooya/handoffs"] = (
        201,
        {"handoff_id": "hof_1", "id": "hof_1", "redirect_url": "https://jooya.test/import/hof_1"},
    )
    master = await make_resume(api)
    text = (await api.post("/v1/exports", json={"resume_id": master["id"], "format": "txt"})).json()
    assert (await api.post(f"/v1/exports/{text['id']}/handoff", json={"product": "jooya"})).status_code == 422
    pdf = (await api.post("/v1/exports", json={"resume_id": master["id"]})).json()
    path = f"/v1/exports/{pdf['id']}/handoff"
    for state, code in (("pending", 409), ("infected", 422)):
        core.scan = state
        assert (await api.post(path, json={"product": "jooya"})).status_code == code
    core.scan = "not_scanned"
    assert (await api.post(path, json={"product": "jooya"}, headers=auth("usr_reza"))).status_code == 404
    assert (await api.post(path, json={"product": "tik"})).status_code == 422
    assert core.named("/products/jooya/handoffs") == []
    answer = await api.post(path, json={"product": "jooya"})
    assert answer.json() == {"redirect_url": "https://jooya.test/import/hof_1"}
    (sent,) = core.named("/products/jooya/handoffs")
    assert (sent["user_id"], sent["purpose"]) == ("usr_sara", "resume")
    assert sent["file_id"] in core.files
    core.scan = "clean"
    assert (await api.post(path, json={"product": "jooya"})).status_code == 201


async def test_visits_and_downloads_are_counted(api: AsyncClient) -> None:
    master = await make_resume(api)
    assert (await api.get("/v1/pages/stats")).json()["total"] == 0
    await api.put("/v1/pages", json={"username": "sara-a", "resume_id": master["id"]})
    assert (await api.post("/v1/public/pages/sara-a/visits")).status_code == 404  # a draft
    await api.post("/v1/pages/publish", json={})
    for _ in range(3):
        assert (await api.post("/v1/public/pages/sara-a/visits")).status_code == 204
    stats = (await api.get("/v1/pages/stats")).json()
    assert (stats["total"], stats["recent"], len(stats["days"]), stats["days"][-1]["visits"]) == (3, 3, 30, 3)
    assert (await api.get("/v1/pages/stats", headers=auth("usr_reza"))).json()["total"] == 0
    link = (await api.post("/v1/share-links", json={"resume_id": master["id"], "allow_download": True})).json()
    await api.get(f"/v1/public/share/{link['token']}")
    assert (await api.get(f"/v1/public/share/{link['token']}/download")).status_code == 200
    seen = (await api.get(f"/v1/share-links/{link['id']}")).json()
    assert (seen["view_count"], seen["download_count"]) == (1, 1)
