"""Published pages and share links: guessing, withdrawing, and stopping at once."""

import hashlib
import itertools
from typing import Any

import pytest
from api_doubles import FakeCore, auth, make_resume
from httpx import AsyncClient

pytestmark = pytest.mark.integration
OPS = auth("usr_staff", "vitrin.ops:read vitrin.ops:write")
ANYONE = {"Authorization": ""}


async def publish(api: AsyncClient, username: str = "sara-a", **body: Any) -> dict[str, Any]:
    resume = await make_resume(api)
    assert (await api.put("/v1/pages", json={"username": username, "resume_id": resume["id"]})).status_code == 200
    answer = await api.post("/v1/pages/publish", json=body)
    assert answer.status_code == 200, answer.text
    return resume


async def test_a_page_stops_the_moment_it_is_unpublished(api: AsyncClient) -> None:
    path = "/v1/public/pages/sara-a"
    assert (await api.get(path)).status_code == 404
    await publish(api)
    seen = await api.get(path, headers=ANYONE)
    assert seen.status_code == 200
    assert seen.headers["cache-control"] == "no-store"
    assert "noindex" in seen.headers["x-robots-tag"]
    # neither the contact fields nor an address written into a sentence
    assert "sara@example.com" not in seen.text
    assert "+98912" not in seen.text
    assert seen.json()["profile"]["contacts"] == {"has_email": True, "has_phone": True}
    assert (await api.post("/v1/pages/publish", json={"publish": False})).json()["status"] == "unpublished"
    gone = await api.get(path, headers=ANYONE)
    assert gone.status_code == 410
    assert "Sara" not in gone.text
    assert (await api.post(f"{path}/challenge", headers=ANYONE)).status_code == 410


async def test_later_edits_and_the_trash(api: AsyncClient) -> None:
    resume = await publish(api, visibility="public", indexable=True)
    seen = await api.get("/v1/public/pages/sara-a", params={"lang": "en"})
    assert "x-robots-tag" not in seen.headers
    patch = [{"op": "replace", "path": "/basics/headline/en", "value": "Not public yet"}]
    await api.patch(f"/v1/resumes/{resume['id']}", json=patch, headers={"If-Match": '"1"'})
    later = await api.get("/v1/public/pages/sara-a", params={"lang": "en"})
    assert later.json()["profile"]["headline"] == "Backend Engineer"
    await api.delete(f"/v1/resumes/{resume['id']}")
    assert (await api.get("/v1/public/pages/sara-a")).status_code == 410


async def test_usernames(api: AsyncClient) -> None:
    await publish(api)
    taken = await api.put("/v1/pages", json={"username": "Sara-A"}, headers=auth("usr_reza"))
    assert taken.status_code == 409
    for name in ("admin", "a--b", "-ab", "x y z"):
        assert (await api.put("/v1/pages", json={"username": name})).status_code in (409, 422), name


async def test_a_page_with_no_name_or_resume_is_not_published(api: AsyncClient) -> None:
    assert (await api.post("/v1/pages/publish", json={})).status_code == 404
    await api.put("/v1/pages", json={"username": "sara-a"})
    assert (await api.post("/v1/pages/publish", json={})).status_code == 422
    await api.post("/v1/resumes", json={"title": "Empty"})
    assert (await api.post("/v1/pages/publish", json={})).status_code == 422


async def test_staff_suspend_a_reported_page(api: AsyncClient, core: FakeCore) -> None:
    await publish(api)
    report = {"reason": "impersonation", "details": "This is not her"}
    assert (await api.post("/v1/public/pages/sara-a/reports", json=report, headers=ANYONE)).status_code == 202
    listed = (await api.get("/v1/ops/reports", headers=OPS)).json()[0]
    path = f"/v1/ops/pages/{listed['page_id']}"
    assert (await api.post(f"{path}/suspend", json={"reason": "impersonation"})).status_code == 403
    done = await api.post(f"{path}/suspend", json={"reason": "impersonation"}, headers=OPS)
    assert done.json() == {"id": listed["page_id"], "status": "suspended", "notified": True}
    assert (await api.get("/v1/public/pages/sara-a")).status_code == 410
    assert [(p["username"], p["reason"]) for p in (await api.get("/v1/ops/pages", headers=OPS)).json()] == [
        ("sara-a", "impersonation")
    ]
    assert (await api.get("/v1/ops/pages")).status_code == 403
    # the owner cannot bring it back
    for body in ({}, {"publish": False}):
        assert (await api.post("/v1/pages/publish", json=body)).status_code == 403
    assert (await api.post(f"{path}/restore", headers=OPS)).json()["status"] == "unpublished"
    assert (await api.post("/v1/pages/publish", json={})).json()["status"] == "unlisted"
    assert (await api.post(f"/v1/ops/reports/{listed['id']}/close", headers=OPS)).json()["status"] == "closed"
    assert (await api.get("/v1/ops/reports", headers=OPS)).json() == []


async def test_a_visitors_message(api: AsyncClient, core: FakeCore) -> None:
    await publish(api)
    path = "/v1/public/pages/sara-a"
    challenge = (await api.post(f"{path}/challenge", headers=ANYONE)).json()
    prefix = "0" * challenge["difficulty"]
    nonce = next(
        n
        for n in itertools.count()
        if hashlib.sha256(f"{challenge['challenge']}:{n}".encode()).hexdigest().startswith(prefix)
    )
    body = {
        "sender_name": "Reza",
        "sender_contact": "reza@example.com",
        "message": "Shall we talk about a role?",
        "challenge_token": challenge["challenge"],
        "nonce": nonce,
    }
    assert (await api.post(f"{path}/contact", json={**body, "nonce": nonce + 1}, headers=ANYONE)).status_code == 422
    sent = await api.post(f"{path}/contact", json=body, headers=ANYONE)
    assert (sent.status_code, sent.json()["status"]) == (201, "sent")
    # one solved check, one message
    assert (await api.post(f"{path}/contact", json=body, headers=ANYONE)).status_code == 422
    inbox = (await api.get("/v1/pages/messages")).json()
    assert [m["message"] for m in inbox] == [body["message"]]
    assert (await api.get("/v1/pages/messages", headers=auth("usr_reza"))).json() == []
    marked = f"/v1/pages/messages/{inbox[0]['id']}"
    assert (await api.patch(marked, json={"status": "read"}, headers=auth("usr_reza"))).status_code == 404
    assert (await api.patch(marked, json={"status": "read"})).json()["status"] == "read"
    # the notice says nothing about the message or its sender
    notice = str(core.named("/notifications"))
    assert "Reza" not in notice
    assert "role" not in notice


async def test_a_share_link_can_be_withdrawn(api: AsyncClient, sql) -> None:
    resume = await make_resume(api)
    made = (await api.post("/v1/share-links", json={"resume_id": resume["id"], "purpose": "Bank"})).json()
    assert len(made["token"]) >= 43  # 256 random bits
    assert made["token"] not in str(sql("SELECT * FROM share_links").all())
    path = f"/v1/public/share/{made['token']}"
    seen = await api.get(path, headers=ANYONE)
    assert seen.status_code == 200
    assert (seen.headers["cache-control"], "noindex" in seen.headers["x-robots-tag"]) == ("no-store", True)
    assert "email" not in seen.json()["content"]["basics"]["contacts"]
    assert (await api.get(f"{path}/download", headers=ANYONE)).status_code == 403
    assert (await api.get(f"/v1/public/share/{made['token'][:-1]}x")).status_code == 404
    link = f"/v1/share-links/{made['id']}"
    shown = (await api.get(link)).json()
    assert shown["view_count"] == 1
    assert "token" not in shown
    assert (await api.delete(link)).status_code == 204
    for url in (path, f"{path}/download"):
        assert (await api.get(url, headers=ANYONE)).status_code == 410


async def test_visitor_preview_uses_share_redactions_without_issuing_a_link(api: AsyncClient, sql) -> None:
    resume = await make_resume(api)
    path = f"/v1/resumes/{resume['id']}"
    hidden = [{"op": "add", "path": "/experience/0/highlights/0/hidden", "value": True}]
    assert (await api.patch(path, json=hidden, headers={"If-Match": '"1"'})).status_code == 200
    params = {"audience": "recipient", "language": "en"}
    assert (await api.get(path + "/preview", params=params, headers=auth("usr_other"))).status_code == 404
    for contacts in (True, False):
        answer = await api.get(path + "/preview", params={**params, "show_contacts": contacts})
        assert answer.status_code == 200
        shown = answer.json()
        assert shown["audience"] == "recipient"
        assert shown["version_no"] == 2
        assert shown["show_contacts"] is contacts
        assert ("sara@example.com" in shown["text"]) is contacts
        assert "Answered support tickets" not in shown["text"]
        assert "Built payment services" in shown["text"]
    assert sql("SELECT count(*) FROM share_links").scalar_one() == 0
    made = (await api.post("/v1/share-links", json={"resume_id": resume["id"], "allow_download": True})).json()
    public = f"/v1/public/share/{made['token']}"
    actual = await api.get(public + "/pages", params={"lang": "en"}, headers=ANYONE)
    assert actual.json() == {k: shown[k] for k in ("text", "pages", "count")}
    assert sql("SELECT view_count FROM share_links").scalar_one() == 0
    sql("UPDATE share_links SET expires_at = now() - interval '1 second'")
    for suffix in ("", "/pages", "/download"):
        assert (await api.get(public + suffix, headers=ANYONE)).status_code == 410


async def test_links_end_with_time_with_the_resume_and_with_the_limit(api: AsyncClient, sql) -> None:
    resume = await make_resume(api)
    body = {"resume_id": resume["id"], "allow_download": True}
    assert (await api.post("/v1/share-links", json={**body, "expires_in_days": 90})).status_code == 422
    tokens = [(await api.post("/v1/share-links", json=body)).json()["token"] for _ in range(3)]
    assert (await api.post("/v1/share-links", json=body)).status_code == 403
    file = await api.get(f"/v1/public/share/{tokens[0]}/download", headers=ANYONE)
    assert file.status_code == 200, file.text
    assert file.headers["content-type"] == "application/pdf"
    assert file.content.startswith(b"%PDF")
    assert "no-store" in file.headers["cache-control"]
    sql("UPDATE share_links SET expires_at = now() - interval '1 second' WHERE id = (SELECT id FROM share_links LIMIT 1)")
    states = [(await api.get(f"/v1/public/share/{t}")).status_code for t in tokens]
    assert sorted(states) == [200, 200, 410]
    await api.delete(f"/v1/resumes/{resume['id']}")
    assert {(await api.get(f"/v1/public/share/{t}")).status_code for t in tokens} == {410}
    # taking the résumé back does not open the links again
    await api.post(f"/v1/resumes/{resume['id']}/undelete")
    assert {(await api.get(f"/v1/public/share/{t}")).status_code for t in tokens} == {410}
