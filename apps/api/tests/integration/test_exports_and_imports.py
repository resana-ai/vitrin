import io
import zipfile

import docx
import pytest
from api_doubles import CORE, FakeCore, auth, make_resume
from httpx import AsyncClient
from model_double import ScriptedModel
from vitrin_api import housekeeping

pytestmark = pytest.mark.integration


@pytest.mark.parametrize("format_", ["txt", "docx"])
async def test_a_file_holds_the_resume_and_is_kept_in_core(api: AsyncClient, core: FakeCore, format_: str) -> None:
    resume = await make_resume(api)
    body = {"resume_id": resume["id"], "format": format_, "language": "en"}
    export = await api.post("/v1/exports", json=body)
    assert export.status_code == 201, export.text
    done = export.json()
    assert done["status"] == "completed"
    assert done["round_trip_score"] >= 0.95
    assert done["url"].startswith(f"{CORE}/blob/")
    stored = next(iter(core.files.values()))
    if format_ == "docx":
        text = "\n".join(p.text for p in docx.Document(io.BytesIO(stored[stored.index(b"PK") :])).paragraphs)
    else:
        text = stored.decode(errors="ignore")
    for part in ("Sara Ahmadi", "Example Pay", "Built payment services", "PostgreSQL"):
        assert part in text
    again = (await api.get(f"/v1/exports/{done['id']}")).json()
    assert again["url"]
    assert [e["id"] for e in (await api.get("/v1/exports")).json()] == [done["id"]]


@pytest.mark.parametrize("format_", ["tex", "md"])
async def test_utf8_source_files_use_a_core_supported_type(api: AsyncClient, core: FakeCore, format_: str) -> None:
    resume = await make_resume(api)
    export = await api.post("/v1/exports", json={"resume_id": resume["id"], "format": format_, "language": "en"})
    assert export.status_code == 201
    [upload] = core.named("/files/direct")
    assert b"Content-Type: text/plain\r\n" in upload
    assert f'.{format_}"'.encode() in upload
    assert b"Sara Ahmadi" in next(iter(core.files.values()))


async def test_pdf_is_rendered_by_core_and_read_back(api: AsyncClient, core: FakeCore, sql) -> None:
    resume = await make_resume(api)
    done = (await api.post("/v1/exports", json={"resume_id": resume["id"], "language": "en"})).json()
    html = core.named("/documents/render")[0]["html"]
    assert "Built payment services with Python and PostgreSQL" in html
    # the double renders an empty page, and the score says so
    assert done["round_trip_score"] < 0.5
    event = sql("SELECT payload FROM outbox_events WHERE topic = 'vitrin.resume' ORDER BY created_at DESC").scalar()
    assert '"round_trip": "warning"' in event or '"round_trip":"warning"' in event


@pytest.mark.parametrize("format_", ["pdf", "png", "zip"])
@pytest.mark.parametrize("malformed", [False, True])
async def test_no_broken_download_after_render_failure(
    api: AsyncClient, core: FakeCore, sql, format_: str, malformed: bool
) -> None:
    resume = await make_resume(api)
    if malformed:
        core.replies["/documents/render"] = (200, {"file_id": None})
    else:
        core.down.add("/documents")
    answer = await api.post("/v1/exports", json={"resume_id": resume["id"], "format": format_})
    assert answer.status_code == 503
    assert answer.json()["code"] == "EXPORT_UNAVAILABLE"
    assert sql("SELECT status FROM exports").scalar() == "failed"
    [row] = (await api.get("/v1/exports")).json()
    assert row["url"] is None
    assert row["version_id"] == resume["current_version"]["id"]
    assert row["error"]
    assert row["format"] == format_
    assert not core.files
    core.replies.clear()
    core.down.clear()
    retry = await api.post("/v1/exports", json={"version_id": row["version_id"], "format": format_})
    assert retry.status_code == 201
    assert retry.json()["url"]


async def test_pasted_text_waits_for_confirmation(api: AsyncClient) -> None:
    text = "Sara Ahmadi. I use Python and Docker."
    task = await api.post("/v1/imports", data={"kind": "text", "text": text})
    assert task.status_code == 202, task.text
    done = task.json()
    assert (done["status"], done["extraction"]["method"]) == ("ready", "basic")
    facts = (await api.get(f"/v1/imports/{done['id']}")).json()["facts"]
    assert {f["payload"]["name"] for f in facts} == {"Python", "Docker"}
    assert {f["status"] for f in facts} == {"pending"}

    python = next(f["id"] for f in facts if f["payload"]["name"] == "Python")
    body = {"fact_ids": [python], "create_resume_title": "From text"}
    applied = (await api.post(f"/v1/imports/{done['id']}/apply", json=body)).json()
    assert applied["confirmed"] == [python]
    resume = (await api.get(f"/v1/resumes/{applied['resume']['id']}")).json()
    assert resume["current_version"]["content"]["skills"] == [{"name": {"en": "Python"}}]

    polled = (await api.get(f"/v1/tasks/{done['id']}")).json()
    assert (polled["task_id"], polled["status"]) == (done["id"], "applied")
    stream = await api.get(f"/v1/tasks/{done['id']}", headers={"Accept": "text/event-stream"})
    assert stream.headers["content-type"].startswith("text/event-stream")
    assert "event: message" in stream.text
    assert "event: done" in stream.text


async def test_unavailable_reader_is_not_shown_as_an_active_scan(api: AsyncClient, core: FakeCore) -> None:
    core.replies["/documents/parse"] = (503, {"code": "UNAVAILABLE", "title": "offline"})
    files = {"file": ("cv.pdf", b"%PDF-1.7 synthetic", "application/pdf")}
    task = (await api.post("/v1/imports", data={"kind": "cv_file"}, files=files)).json()
    assert task["status"] == "scanning"
    assert task["error"] == "document_service_unavailable"
    assert (await api.get(f"/v1/imports/{task['id']}")).json()["error"] == task["error"]
    retried = (await api.post(f"/v1/imports/{task['id']}/retry")).json()
    assert retried["id"] == task["id"]
    assert retried["status"] == "parsing"
    assert retried["error"] is None


async def test_a_file_waits_for_its_scan(api: AsyncClient, core: FakeCore, sessions, model: ScriptedModel) -> None:
    core.replies["/documents/parse"] = (409, {"code": "CORE_SCAN_PENDING", "title": "scanning"})
    files = {"file": ("cv.pdf", b"%PDF-1.7 synthetic", "application/pdf")}
    task = (await api.post("/v1/imports", data={"kind": "cv_file"}, files=files)).json()
    assert task["status"] == "scanning"
    assert task["error"] is None
    del core.replies["/documents/parse"]
    core.parsed = {
        "status": "parsed",
        "text": "Sara Ahmadi, Backend Engineer. Python",
        "fields": {"name": {"value": "Sara Ahmadi", "confidence": 0.99}},
    }
    assert (await housekeeping.run(sessions, model))["imports"] == 1
    assert (await api.get(f"/v1/imports/{task['id']}")).json()["status"] == "ready"
    assert (await api.post(f"/v1/imports/{task['id']}/retry")).status_code == 409
    assert (await api.delete(f"/v1/imports/{task['id']}")).status_code == 204
    assert core.files == {}
    assert (await api.get("/v1/facts")).json() == []


async def test_what_cannot_be_imported_says_so(api: AsyncClient) -> None:
    assert (await api.post("/v1/imports", data={"kind": "profile"})).status_code == 503
    assert (await api.post("/v1/imports", data={"kind": "github", "text": "a b/../c"})).status_code == 422
    files = {"file": ("cv.pdf", b"MZ not a pdf", "application/pdf")}
    assert (await api.post("/v1/imports", data={"kind": "cv_file"}, files=files)).status_code == 415
    assert (await api.post("/v1/imports", data={"kind": "linkedin_export"}, files=files)).status_code == 422
    assert (await api.post("/v1/imports", data={"kind": "text"})).status_code == 422


async def test_linkedin_export_keeps_no_file(api: AsyncClient, core: FakeCore) -> None:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        archive.writestr("Positions.csv", "Company Name,Title,Started On,Finished On,Description\nResana,Engineer,2022,,\n")
        archive.writestr("messages.csv", "From,Body\nA,private\n")
    files = {"file": ("export.zip", buffer.getvalue(), "application/zip")}
    task = (await api.post("/v1/imports", data={"kind": "linkedin_export"}, files=files)).json()
    assert (task["status"], task["extraction"]["facts"]) == ("ready", 1)
    assert core.files == {}


async def test_support_ticket_and_its_answer(api: AsyncClient, core: FakeCore) -> None:
    body = {"email": "sara@example.com", "category": "bug", "subject": "Help", "message": "It fails"}
    ticket = (await api.post("/v1/support/tickets", json=body)).json()
    assert ticket["status"] == "success"
    ops = auth("usr_staff", "vitrin.ops:read vitrin.ops:write")
    answered = await api.post(f"/v1/ops/tickets/{ticket['ticket_id']}/answer", json={"answer": "Fixed"}, headers=ops)
    assert answered.json()["notified"] is True
    assert core.named("/notifications")[0]["user_ids"] == ["usr_sara"]
    assert (await api.get("/v1/support/tickets")).json()[0]["answer"] == "Fixed"
