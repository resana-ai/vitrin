"""Copies for a job follow their base only with a yes, and one file holds everything an application needs."""

import copy
import io
import zipfile
from typing import Any

import pytest
from api_doubles import CONTENT, JOB, FakeCore, auth, make_resume
from httpx import AsyncClient
from model_double import ScriptedModel

pytestmark = pytest.mark.integration


async def _save(api: AsyncClient, resume_id: str, content: dict[str, Any]) -> dict[str, Any]:
    now = (await api.get(f"/v1/resumes/{resume_id}")).json()
    saved = await api.patch(
        f"/v1/resumes/{resume_id}", json={"content": content}, headers={"If-Match": f'"{now["version"]}"'}
    )
    assert saved.status_code == 200, saved.text
    after: dict[str, Any] = saved.json()
    return after


async def test_a_change_in_the_base_is_offered_to_the_copy_and_never_forced(api: AsyncClient) -> None:
    master = await make_resume(api)
    done = (await api.post("/v1/ai/tailor", json={"master_id": master["id"], "job_text": JOB})).json()
    path = f"/v1/resumes/{done['variant_id']}/base"
    assert (await api.get(path)).json()["offers"] == []  # the other order of the lines is no difference

    changed = copy.deepcopy(CONTENT)
    changed["basics"]["headline"]["en"] = "Senior Backend Engineer"
    changed["experience"][0]["highlights"].append({"text": {"en": "Led a team of four"}})
    changed["awards"] = [{"title": {"en": "Best payment product"}}]
    await _save(api, master["id"], changed)
    found = (await api.get(path)).json()
    assert [(o["section"], o["kind"], o["own"]) for o in found["offers"]] == [
        ("basics", "change", False),
        ("experience", "change", False),
        ("awards", "add", False),
    ]
    headline, work, award = found["offers"]
    body = {"base_version_id": found["base"]["version_id"], "take": [headline["id"], award["id"]]}
    assert (await api.post(path, json={**body, "take": ["0" * 16]})).status_code == 409
    assert (await api.post(path, json=body, headers=auth("usr_reza"))).status_code == 404
    taken = (await api.post(path, json=body)).json()
    assert (taken["taken"], taken["left"]) == (2, 1)
    content = (await api.get(f"/v1/resumes/{done['variant_id']}")).json()["current_version"]["content"]
    assert content["basics"]["headline"]["en"] == "Senior Backend Engineer"
    assert content["awards"] == changed["awards"]
    assert "Led a team of four" not in str(content)

    # what the person wrote in the copy itself is named before it would be lost
    content["experience"][0]["highlights"][0]["text"]["en"] = "My words for this job"
    await _save(api, done["variant_id"], content)
    left = (await api.get(path)).json()["offers"]
    assert [(o["id"], o["own"]) for o in left] == [(work["id"], True)]
    put_away = await api.post(path, json={"base_version_id": body["base_version_id"], "leave_rest": True})
    assert put_away.json()["left"] == 0
    assert (await api.get(path)).json()["offers"] == []


async def test_only_a_copy_has_a_base(api: AsyncClient) -> None:
    master = await make_resume(api)
    assert (await api.get(f"/v1/resumes/{master['id']}/base")).status_code == 422


async def test_one_file_holds_the_resume_and_the_letter(api: AsyncClient, core: FakeCore, model: ScriptedModel) -> None:
    master = await make_resume(api)
    model.answers["requirements"] = {"requirements": []}
    model.answers["cover_letter"] = {"content": "Dear team, I built payment services with Python and PostgreSQL."}
    letter = await api.post(
        "/v1/cover-letters",
        json={"resume_id": master["id"], "job": {"text": JOB, "title": "Backend Engineer"}, "language": "en"},
    )
    if letter.status_code != 201:
        pytest.fail(letter.text)
    changed = "Dear team, I built payment services."
    edited = await api.put(f"/v1/cover-letters/{letter.json()['id']}", json={"content": changed})
    assert edited.json()["content"] == changed
    file = await api.get(f"/v1/cover-letters/{letter.json()['id']}/file")
    assert (file.status_code, file.content[:4]) == (200, b"%PDF")
    page = core.named("/documents/render")[-1]["html"]
    assert changed in page
    assert "Sara Ahmadi" in page
    assert "Example Pay" not in page  # the letter's page is not the résumé again
    assert (await api.get(f"/v1/cover-letters/{letter.json()['id']}/file", headers=auth("usr_reza"))).status_code == 404

    done = await api.post("/v1/exports", json={"resume_id": master["id"], "format": "zip", "language": "en"})
    assert done.status_code == 201, done.text
    stored = next(data for data in core.files.values() if b"PK" in data)
    with zipfile.ZipFile(io.BytesIO(stored[stored.index(b"PK") :])) as archive:
        names = archive.namelist()
    assert [n.rsplit(".", 1)[1] for n in names] == ["pdf", "docx", "txt", "pdf"]
    assert names[-1] == "Cover letter.pdf"


async def test_a_line_put_aside_is_kept_and_printed_nowhere(api: AsyncClient, core: FakeCore) -> None:
    content = copy.deepcopy(CONTENT)
    content["experience"][0]["highlights"].append({"text": {"en": "An old side task"}, "hidden": True})
    content["projects"] = [{"name": {"en": "A forgotten project"}, "hidden": True}]
    resume = (await api.post("/v1/resumes", json={"title": "Main", "content": content})).json()
    await api.get(f"/v1/resumes/{resume['id']}/preview?language=en")
    page = core.named("/documents/render")[-1]["html"]
    assert "Built payment services" in page
    link = (await api.post("/v1/share-links", json={"resume_id": resume["id"], "expires_in_days": 7})).json()
    shared = (await api.get(f"/v1/public/share/{link['token']}")).text
    for hidden in ("An old side task", "A forgotten project"):
        assert hidden not in page
        assert hidden not in shared
    assert "An old side task" in (await api.get(f"/v1/resumes/{resume['id']}")).text


async def test_next_steps_come_from_the_persons_own_rows(api: AsyncClient) -> None:
    assert (await api.get("/v1/next-steps")).json() == []
    master = await make_resume(api)
    done = (await api.post("/v1/ai/tailor", json={"master_id": master["id"], "job_text": JOB})).json()
    steps = (await api.get("/v1/next-steps")).json()
    assert [(s["kind"], s["resume_id"]) for s in steps] == [("not_sent", done["variant_id"])]
    changed = copy.deepcopy(CONTENT)
    changed["basics"]["headline"]["en"] = "Senior Backend Engineer"
    await _save(api, master["id"], changed)
    steps = (await api.get(f"/v1/next-steps?resume_id={done['variant_id']}")).json()
    assert [(s["kind"], s["count"]) for s in steps] == [("base_changed", 1), ("not_sent", 0)]
    assert (await api.get(f"/v1/next-steps?resume_id={master['id']}")).json() == []
    assert (await api.get("/v1/next-steps", headers=auth("usr_reza"))).json() == []

    # "not useful" is remembered, for this person and this step only
    key = {"key": steps[0]["key"]}
    assert (await api.post("/v1/next-steps/put-away", json=key, headers=auth("usr_reza"))).status_code == 204
    assert len((await api.get("/v1/next-steps")).json()) == 2
    for _ in range(2):
        assert (await api.post("/v1/next-steps/put-away", json=key)).status_code == 204
    assert [s["kind"] for s in (await api.get("/v1/next-steps")).json()] == ["not_sent"]
    assert (await api.post("/v1/next-steps/put-away", json={"key": "x' or 1"})).status_code == 422

    await api.post("/v1/exports", json={"resume_id": done["variant_id"], "format": "txt", "language": "en"})
    assert (await api.get("/v1/next-steps")).json() == []
