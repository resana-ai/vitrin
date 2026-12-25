"""Links with a password and comments, a résumé by e-mail, and files of other tools."""

import gc
import hashlib
import io
import itertools
import json
import uuid
import zipfile
from typing import Any

import httpx
import pytest
from api_doubles import CONTENT, FakeCore, auth, make_resume
from httpx import AsyncClient
from vitrin_api.db import database
from vitrin_api.services import github

pytestmark = pytest.mark.integration
ANYONE = {"Authorization": ""}
SECRET = "a good password"


async def link(api: AsyncClient, resume: dict[str, Any], **body: Any) -> dict[str, Any]:
    made = await api.post("/v1/share-links", json={"resume_id": resume["id"], **body})
    assert made.status_code == 201, made.text
    answer: dict[str, Any] = made.json()
    return answer


async def test_a_password_guards_everything_behind_the_link(api: AsyncClient, sql) -> None:
    resume = await make_resume(api)
    body = {"resume_id": resume["id"], "slug": "sara-ahmadi"}
    assert (await api.post("/v1/share-links", json=body)).status_code == 422  # can be guessed
    made = await link(api, resume, slug="Sara-Ahmadi", password=SECRET, allow_download=True, card=True)
    assert made["url"].endswith("/r/sara-ahmadi")
    assert made["qr"].startswith("data:image/")
    assert SECRET not in str(sql("SELECT * FROM share_links").all())
    path = "/v1/public/share/sara-ahmadi"
    for part in ("", "/pages", "/download", "/challenge"):
        shut = await api.get(path + part, headers=ANYONE)
        assert (shut.status_code, "Sara" in shut.text) == (401, False), part
    assert (await api.get(f"{path}/card", headers=ANYONE)).json() == {}

    assert (await api.post(f"{path}/unlock", json={"password": "no"}, headers=ANYONE)).status_code == 403
    opened = await api.post(f"{path}/unlock", json={"password": SECRET}, headers=ANYONE)
    key = {**ANYONE, "X-Share-Pass": opened.json()["pass"]}
    assert (await api.get(path, headers=key)).json()["content"]["basics"]["full_name"]["en"] == "Sara Ahmadi"
    assert (await api.get(f"{path}/pages", headers=key)).json()["count"] == 1
    assert (await api.get(f"{path}/download", headers=key)).content.startswith(b"%PDF")
    until, _, signature = key["X-Share-Pass"].partition(".")
    for forged in (f"{int(until) + 1}.{signature}", f"{until}.", "x", "9" * 90):
        assert (await api.get(path, headers={**key, "X-Share-Pass": forged})).status_code == 401
    # a new password shuts out whoever had the old one
    await api.patch(f"/v1/share-links/{made['id']}", json={"password": "another password"})
    assert (await api.get(path, headers=key)).status_code == 401
    assert (await api.patch(f"/v1/share-links/{made['id']}", json={"password": None})).status_code == 422


async def test_five_wrong_passwords_close_the_door_for_a_while(api: AsyncClient, sql) -> None:
    made = await link(api, await make_resume(api), password=SECRET)
    path = f"/v1/public/share/{made['token']}/unlock"
    tries = [(await api.post(path, json={"password": "wrong"}, headers=ANYONE)).status_code for _ in range(6)]
    assert tries == [403] * 5 + [429]
    assert (await api.post(path, json={"password": SECRET}, headers=ANYONE)).status_code == 429
    sql("UPDATE share_links SET locked_until = now() - interval '1 second'")
    assert (await api.post(path, json={"password": SECRET}, headers=ANYONE)).status_code == 200


async def test_a_refused_request_gives_its_connection_back_at_once(api: AsyncClient) -> None:
    made = await link(api, await make_resume(api), password=SECRET)
    gc.disable()  # the collector would hide a session that nobody closed
    try:
        for _ in range(7):
            await api.post(f"/v1/public/share/{made['token']}/unlock", json={"password": "wrong"}, headers=ANYONE)
            assert database().engine.pool.checkedout() == 0  # type: ignore[attr-defined]
    finally:
        gc.enable()


async def test_an_address_belongs_to_one_link_at_a_time(api: AsyncClient) -> None:
    mine = await link(api, await make_resume(api), slug="sara", password=SECRET)
    other = auth("usr_reza")
    theirs = {"resume_id": (await make_resume(api, headers=other))["id"], "slug": "sara", "password": SECRET}
    assert (await api.post("/v1/share-links", json=theirs, headers=other)).status_code == 409
    assert (await api.delete(f"/v1/share-links/{mine['id']}")).status_code == 204
    assert (await api.get("/v1/public/share/sara", headers=ANYONE)).status_code == 410
    # an old address does not lead to a stranger's résumé, but the person may use it again
    assert (await api.post("/v1/share-links", json=theirs, headers=other)).status_code == 409
    await link(api, await make_resume(api), slug="sara", password=SECRET)
    for bad in ("ab", "-abc", "abc-", "a--bc", "سارا", "a/b/c/d", "x" * 41):
        again = {**theirs, "slug": bad}
        assert (await api.post("/v1/share-links", json=again, headers=other)).status_code == 422, bad


async def test_contacts_are_hidden_from_the_page_the_pictures_and_the_file(api: AsyncClient, core: FakeCore) -> None:
    referee = {"name": {"en": "Reza"}, "email": "reza@example.com", "phone": "+989121111111"}
    content = {**CONTENT, "references": [referee]}
    resume = (await api.post("/v1/resumes", json={"title": "R", "content": content})).json()
    for shown in (False, True):
        made = await link(api, resume, show_contacts=shown, allow_download=True)
        path = f"/v1/public/share/{made['token']}"
        page = (await api.get(path, headers=ANYONE)).text
        core.calls.clear()
        assert (await api.get(f"{path}/download", params={"lang": "en"}, headers=ANYONE)).status_code == 200
        html = core.named("/documents/render")[0]["html"]
        for private in ("sara@example.com", "+989120000000", "reza@example.com", "+989121111111"):
            assert (private in page) is shown, private
            assert (private in html.replace("<wbr>", "")) is shown, private


async def test_a_hidden_section_does_not_leave_the_account(api: AsyncClient, core: FakeCore) -> None:
    content = {**CONTENT, "design": {"hidden": ["skills", "summary"], "template": "columns"}}
    resume = (await api.post("/v1/resumes", json={"title": "R", "content": content})).json()
    made = await link(api, resume)
    seen = (await api.get(f"/v1/public/share/{made['token']}", headers=ANYONE)).text
    assert "Example Pay" in seen
    assert "Kubernetes" not in seen
    assert '"name":{"en":"PostgreSQL"}' not in seen  # the skill; a line of the job may still say the word
    assert "Builds payment services" not in seen
    preview = (await api.get(f"/v1/resumes/{resume['id']}/preview", params={"language": "en"})).json()
    assert preview["design"]["accent"] == "#3b4a8f"  # the template's own, where the person chose none
    assert {s["name"]: s["hidden"] for s in preview["sections"]} == {"summary": True, "experience": False, "skills": True}


async def test_the_owner_hears_of_the_first_opening_only(api: AsyncClient, core: FakeCore) -> None:
    made = await link(api, await make_resume(api), card=True)
    path = f"/v1/public/share/{made['token']}"
    assert (await api.get(f"{path}/card", params={"lang": "en"})).json() == {
        "name": "Sara Ahmadi",
        "headline": "Backend Engineer",
    }
    assert core.named("/notifications") == []
    for _ in range(3):
        assert (await api.get(path, headers=ANYONE)).status_code == 200
    (notice,) = core.named("/notifications")
    assert notice["user_ids"] == ["usr_sara"]
    assert (await api.get(f"/v1/share-links/{made['id']}")).json()["view_count"] == 3


async def solve(api: AsyncClient, path: str) -> dict[str, Any]:
    given = (await api.get(f"{path}/challenge", headers=ANYONE)).json()
    start = "0" * given["difficulty"]
    said = given["challenge"]
    nonce = next(n for n in itertools.count() if hashlib.sha256(f"{said}:{n}".encode()).hexdigest().startswith(start))
    return {"challenge_token": said, "nonce": nonce}


async def test_a_proposal_enters_the_resume_only_when_accepted(api: AsyncClient) -> None:
    resume = await make_resume(api)
    quiet = await link(api, resume)
    assert (await api.get(f"/v1/public/share/{quiet['token']}/challenge", headers=ANYONE)).status_code == 403
    made = await link(api, resume, allow_comments=True)
    path = f"/v1/public/share/{made['token']}"
    lines = (await api.get(path, params={"lang": "en"}, headers=ANYONE)).json()["lines"]
    line = next(x for x in lines if x["text"] == "Answered support tickets")
    note = {"author": "Reza", "language": "en", "path": line["path"], "proposal": "Answered 30 tickets a week"}
    proof = await solve(api, path)
    assert (await api.post(f"{path}/comments", json={**note, **proof}, headers=ANYONE)).status_code == 201
    assert (await api.post(f"{path}/comments", json={**note, **proof}, headers=ANYONE)).status_code == 422  # spent
    wrong = {**note, "path": "/basics/contacts/email", **await solve(api, path)}
    assert (await api.post(f"{path}/comments", json=wrong, headers=ANYONE)).status_code == 422
    empty = {"author": "Reza", **await solve(api, path)}
    assert (await api.post(f"{path}/comments", json=empty, headers=ANYONE)).status_code == 422

    (comment,) = (await api.get("/v1/share-comments")).json()
    assert (comment["quote"], comment["status"]) == ("Answered support tickets", "open")
    assert (await api.get("/v1/share-comments", headers=auth("usr_reza"))).json() == []
    accept = f"/v1/share-comments/{comment['id']}/accept"
    assert (await api.post(accept, headers=auth("usr_reza"))).status_code == 404
    assert (await api.post(accept)).json()["status"] == "accepted"
    assert (await api.post(accept)).status_code == 409
    content = (await api.get(f"/v1/resumes/{resume['id']}")).json()["current_version"]["content"]
    assert content["experience"][0]["highlights"][0]["text"]["en"] == "Answered 30 tickets a week"


async def test_a_proposal_for_a_line_that_changed_is_not_put_in(api: AsyncClient) -> None:
    resume = await make_resume(api)
    path = f"/v1/public/share/{(await link(api, resume, allow_comments=True))['token']}"
    note = {"author": "Reza", "language": "en", "path": "/basics/headline/en", "proposal": "Lead", **await solve(api, path)}
    assert (await api.post(f"{path}/comments", json=note, headers=ANYONE)).status_code == 201
    step = [{"op": "replace", "path": "/basics/headline/en", "value": "Staff Engineer"}]
    await api.patch(f"/v1/resumes/{resume['id']}", json=step, headers={"If-Match": '"1"'})
    (comment,) = (await api.get("/v1/share-comments")).json()
    assert (await api.post(f"/v1/share-comments/{comment['id']}/accept")).status_code == 409
    assert (await api.post(f"/v1/share-comments/{comment['id']}/close")).json()["status"] == "closed"


# ---- by e-mail ---------------------------------------------------------------------------------


def mail(resume: dict[str, Any], **more: Any) -> dict[str, Any]:
    body = {"id": str(uuid.uuid4()), "resume_id": resume["id"], "to": "hr@example.com", "subject": "My résumé"}
    return {**body, "message": "Hello,\nhere is my résumé.", "language": "en", **more}


async def test_a_resume_is_sent_once_and_only_as_the_person_saw_it(api: AsyncClient, core: FakeCore) -> None:
    resume = await make_resume(api)
    body = mail(resume, password=SECRET)
    draft = await api.post("/v1/sendings/draft", json={k: body[k] for k in ("message", "language", "password")})
    assert core.named("/messages") == []
    sent = [(await api.post("/v1/sendings", json=body)).json() for _ in range(2)]
    assert sent[0]["id"] == sent[1]["id"]
    (message,) = core.named("/messages")
    assert message["to"] == "hr@example.com"
    address = next(w for w in message["body"].split() if "/r/" in w)
    assert message["body"].replace(address.rsplit("/", 1)[1], "…") == draft.json()["body"]
    assert "Reply to: sara@example.com" in message["body"]
    assert SECRET not in message["body"]
    opened = f"/v1/public/share/{address.rsplit('/', 1)[1]}"
    assert (await api.get(opened, headers=ANYONE)).status_code == 401
    (row,) = (await api.get("/v1/sendings")).json()
    assert (row["status"], row["version_no"]) == ("delivered", 1)
    assert (await api.get("/v1/sendings", headers=auth("usr_reza"))).json() == []


async def test_what_was_sent_stays_as_it_was(api: AsyncClient, core: FakeCore) -> None:
    resume = await make_resume(api)
    assert (await api.post("/v1/sendings", json=mail(resume))).status_code == 201
    token = next(w for w in core.named("/messages")[0]["body"].split() if "/r/" in w).rsplit("/", 1)[1]
    step = [{"op": "replace", "path": "/basics/headline/en", "value": "Changed later"}]
    await api.patch(f"/v1/resumes/{resume['id']}", json=step, headers={"If-Match": '"1"'})
    assert "Changed later" not in (await api.get(f"/v1/public/share/{token}", headers=ANYONE)).text


async def test_only_the_reviewed_revision_is_sent(api: AsyncClient, core: FakeCore) -> None:
    resume = await make_resume(api)
    body = mail(resume, version_id=resume["current_version"]["id"])
    del body["resume_id"]
    step = [{"op": "replace", "path": "/basics/headline/en", "value": "Unreviewed"}]
    assert (await api.patch(f"/v1/resumes/{resume['id']}", json=step, headers={"If-Match": '"1"'})).is_success
    sent = await api.post("/v1/sendings", json=body)
    assert sent.status_code == 201
    assert sent.json()["version_no"] == 1
    assert "request_tag" not in sent.text
    for change in (
        {"to": "other@example.com"}, {"subject": "Other"}, {"message": "Other body"},
        {"allow_download": False}, {"language": "fa"}, {"password": SECRET},
    ):
        assert (await api.post("/v1/sendings", json=body | change)).status_code == 409
    assert (await api.post("/v1/sendings", json=body, headers=auth("usr_reza"))).status_code == 404
    (message,) = core.named("/messages")
    token = next(w for w in message["body"].split() if "/r/" in w).rsplit("/", 1)[1]
    public = await api.get(f"/v1/public/share/{token}", headers=ANYONE)
    assert public.status_code == 200
    assert "Unreviewed" not in public.text


async def test_legacy_receipt_remains_readable_but_cannot_authorize_a_retry(
    api: AsyncClient, core: FakeCore, sql: Any
) -> None:
    body = mail(await make_resume(api), password=SECRET)
    assert (await api.post("/v1/sendings", json=body)).status_code == 201
    stored = sql("SELECT to_jsonb(s) FROM sendings s").scalar()
    assert len(stored["request_tag"]) == 64
    assert SECRET not in str(stored)
    assert body["message"] not in str(stored)
    sql("UPDATE sendings SET request_tag = NULL")
    assert (await api.post("/v1/sendings", json=body)).status_code == 409
    assert len(core.named("/messages")) == 1
    (receipt,) = (await api.get("/v1/sendings")).json()
    assert receipt["id"] == body["id"]


async def test_disabled_suppressed_and_bad_receipts_cannot_appear_as_sent(api: AsyncClient, core: FakeCore) -> None:
    resume = await make_resume(api)
    for status, reply in [(403, {}), (202, {"status": "suppressed", "id": "skip"}), (202, {})]:
        core.replies["/messages"] = (status, reply)
        body = mail(resume)
        first = await api.post("/v1/sendings", json=body)
        assert first.status_code == 503
        assert first.json()["code"] == ("MAIL_DISABLED" if status == 403 else "NOT_SENT")
        assert (await api.post("/v1/sendings", json=body)).status_code == 503
    assert len(core.named("/messages")) == 3
    rows = (await api.get("/v1/sendings")).json()
    assert len(rows) == 3
    for row in rows:
        assert row["status"] in ("failed", "suppressed")
        assert (await api.get(f"/v1/share-links/{row['link_id']}")).json()["revoked_at"]


async def test_limits_and_failures_of_sending(api: AsyncClient, core: FakeCore) -> None:
    resume = await make_resume(api)
    for bad in ("nobody", "a@b", "a@b.c, d@e.f", "A <a@b.c>", "a@b.c\nBcc: x@y.z"):
        assert (await api.post("/v1/sendings", json=mail(resume, to=bad))).status_code == 422, bad
    core.down = {"/messages"}
    assert (await api.post("/v1/sendings", json=mail(resume))).status_code == 503
    (failed,) = (await api.get("/v1/sendings")).json()
    assert failed["status"] == "failed"
    assert (await api.get(f"/v1/share-links/{failed['link_id']}")).json()["revoked_at"]
    core.down = set()
    codes = [(await api.post("/v1/sendings", json=mail(resume))).status_code for _ in range(10)]
    assert codes == [201] * 9 + [429]
    agent = auth(aud="vitrin", token_type="exchanged", act={"sub": "agent:rahyar", "agent": "rahyar"})
    assert (await api.post("/v1/sendings", json=mail(resume), headers=agent)).status_code == 403


# ---- in and out --------------------------------------------------------------------------------


async def test_a_linkedin_export_becomes_a_resume_with_its_dates_and_links(api: AsyncClient, core: FakeCore) -> None:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        archive.writestr(
            "Profile.csv",
            "First Name,Last Name,Headline,Summary,Geo Location,Websites\n"
            'Sara,Ahmadi,Backend Engineer,Builds things,"Tehran, Iran",[PORTFOLIO:https://sara.example.com]\n',
        )
        archive.writestr(
            "Email Addresses.csv",
            "Email Address,Confirmed,Primary,Updated On\nold@example.com,Yes,No,x\nsara@example.com,Yes,Yes,x\n",
        )
        archive.writestr(
            "Positions.csv",
            "Company Name,Title,Description,Location,Started On,Finished On\n"
            'Example Pay,Engineer,"• Built payments\n• Led two people",Tehran,Mar 2021,\n',
        )
        archive.writestr("Languages.csv", "Name,Proficiency\nEnglish,Full professional proficiency\n")
        archive.writestr("messages.csv", "From,Body\nA,private words\n")
    files = {"file": ("export.zip", buffer.getvalue(), "application/zip")}
    task = (await api.post("/v1/imports", data={"kind": "linkedin_export"}, files=files)).json()
    facts = (await api.get(f"/v1/imports/{task['id']}")).json()["facts"]
    body = {"fact_ids": [f["id"] for f in facts], "create_resume_title": "From LinkedIn"}
    made = (await api.post(f"/v1/imports/{task['id']}/apply", json=body)).json()
    content = (await api.get(f"/v1/resumes/{made['resume']['id']}")).json()["current_version"]["content"]
    assert "private words" not in json.dumps(content)
    assert content["basics"]["full_name"] == {"en": "Sara Ahmadi"}
    assert content["basics"]["contacts"]["email"] == "sara@example.com"
    assert content["basics"]["contacts"]["links"][0]["url"].startswith("https://sara.example.com")
    (job,) = content["experience"]
    assert job["start_date"] == "2021-03"
    assert [h["text"]["en"] for h in job["highlights"]] == ["Built payments", "Led two people"]
    assert content["languages"][0]["level"] == "fluent"


async def test_projects_from_a_public_github_account(api: AsyncClient, monkeypatch: pytest.MonkeyPatch) -> None:
    repo = {"name": "shop", "full_name": "sara/shop", "description": "A shop", "language": "Go", "stargazers_count": 3}
    repo |= {"created_at": "2022-01-02T00:00:00Z", "pushed_at": "2023-05-02T00:00:00Z"}
    answers = {
        "/users/sara": {"name": "Sara", "location": "Tehran, Iran"},
        "/users/sara/repos": [repo, {**repo, "name": "copy", "fork": True}],
    }
    asked = []

    def answer(request: httpx.Request) -> httpx.Response:
        asked.append(request)
        found = answers.get(request.url.path)
        return httpx.Response(200 if found else 404, json=found)

    def client() -> httpx.AsyncClient:
        return httpx.AsyncClient(base_url="https://api.github.com", transport=httpx.MockTransport(answer))

    monkeypatch.setattr(github, "client", client)
    task = await api.post("/v1/imports", data={"kind": "github", "text": "https://github.com/sara"})
    assert task.status_code == 202, task.text
    facts = (await api.get(f"/v1/imports/{task.json()['id']}")).json()["facts"]
    assert [f["payload"]["name"] for f in facts if f["type"] == "project"] == ["shop"]
    assert {f["status"] for f in facts} == {"pending"}
    assert all("authorization" not in request.headers for request in asked)
    assert (await api.post("/v1/imports", data={"kind": "github", "text": "nobody"})).status_code == 404


@pytest.mark.parametrize("format_", ["md", "json", "vitrin", "tex", "png"])
async def test_every_format_is_made_and_kept(api: AsyncClient, core: FakeCore, format_: str) -> None:
    resume = await make_resume(api)
    body = {"resume_id": resume["id"], "format": format_, "language": "en"}
    made = await api.post("/v1/exports", json=body, headers={"Idempotency-Key": uuid.uuid4().hex})
    assert made.status_code in (200, 201), made.text
    (data,) = core.files.values()
    if format_ == "png":
        assert data.startswith(b"\x89PNG")
    else:
        assert b"Example Pay" in data


async def test_a_file_can_be_taken_out_and_read_back(api: AsyncClient, core: FakeCore) -> None:
    resume = await make_resume(api)
    for format_ in ("vitrin", "json"):
        core.files.clear()
        body = {"resume_id": resume["id"], "format": format_, "language": "en"}
        await api.post("/v1/exports", json=body, headers={"Idempotency-Key": uuid.uuid4().hex})
        (data,) = core.files.values()
        read = await api.post("/v1/resumes/read", files={"file": ("r.json", data, "application/json")})
        assert read.status_code == 200, read.text
        content = read.json()["content"]
        assert content["basics"]["full_name"]["en"] == "Sara Ahmadi"
        assert content["experience"][0]["start_date"] == "2021-01"
        assert len(content["experience"][0]["highlights"]) == 2
        assert (await api.post("/v1/resumes", json={"title": "Back", "content": content})).status_code == 201
    for bad in (b"[]", b"{}", b"not json", b'{"basics": 3, "work": "x"}', b"[" * 100_000):
        answer = await api.post("/v1/resumes/read", files={"file": ("r.json", bad, "application/json")})
        assert answer.status_code in (200, 422), bad[:20]
