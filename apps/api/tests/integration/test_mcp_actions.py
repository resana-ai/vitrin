"""The tools that call Vitrin's own routes: complete, no wider than the person, and no new word without their yes."""

import re
import uuid
from inspect import signature
from pathlib import Path
from typing import Any, get_args

import pytest
from api_doubles import AGENT_SCOPES, MANIFEST, FakeCore, agent_auth, auth, make_resume
from httpx import AsyncClient
from mcp.server.mcpserver.exceptions import ToolError
from model_double import ScriptedModel
from vitrin_api.mcp.actions import ACTIONS, BY_HAND, NO_TOOL, ROUTES, Routes, table
from vitrin_api.mcp.address import address
from vitrin_api.mcp.tools import TOOLS

ROOT = Path(__file__).resolve().parents[4]
SCOPES = set(AGENT_SCOPES.split())
AGENT = agent_auth(scope=AGENT_SCOPES)
# values that would lead to another address
BAD = ("../", "x/../../other", "%2e%2e%2f", "a/b", "a?b", "a#b", ".", "..", "")
HEADLINE = "/basics/headline/en"


async def content(api: AsyncClient, resume_id: str) -> dict[str, Any]:
    found: dict[str, Any] = (await api.get(f"/v1/resumes/{resume_id}")).json()["current_version"][
        "content"
    ]
    return found


def test_every_route_has_a_tool_or_a_reason() -> None:
    tools = [action.route for action in ACTIONS] + [
        r for _, routes in BY_HAND.values() for r in routes
    ]
    assert len(tools) == len(set(tools))
    assert not set(tools) & set(NO_TOOL)
    assert set(tools) | set(NO_TOOL) == set(ROUTES)


def test_the_manifest_the_table_and_the_classes_agree() -> None:
    assert MANIFEST["tools"] == {a.name: a.kind for a in ACTIONS} | {
        name: kind for name, (kind, _) in BY_HAND.items()
    }
    assert (ROOT / "docs/agent-actions.md").read_text(encoding="utf-8") == table()


def test_no_tool_needs_a_permission_agents_do_not_have() -> None:
    approved = {"vitrin.facts:read", "vitrin.facts:write", "vitrin.imports:write"}
    assert approved <= SCOPES
    declared = {s["name"]: s for s in MANIFEST["scopes"]}
    assert all(declared[name]["outside"] is False for name in approved)
    assert not SCOPES & {"vitrin.ops:read", "vitrin.ops:write"}
    assert {action.scope for action in ACTIONS if action.scope} <= SCOPES
    waits = [action for action in ACTIONS if action.kind in ("outward", "critical")]
    assert all(action.asks and action.scope for action in waits)


async def test_reading_shows_the_texts_and_not_the_contacts(use: Any, api: AsyncClient) -> None:
    resume = await make_resume(api)
    failed, found = await use("get_resume", {"resume_id": resume["id"]})
    assert not failed
    assert found["content"]["basics"]["headline"]["en"] == "Backend Engineer"
    assert found["content"]["basics"]["contacts"]["phone"] == "(saved, not shown)"
    assert "+989120000000" not in str(found)
    failed, said = await use("get_resume", {"resume_id": resume["id"]}, agent_auth("usr_reza"))
    assert failed
    assert "not-found" in said


async def test_new_words_wait_for_a_yes_to_the_exact_text(
    use: Any, api: AsyncClient, core: FakeCore
) -> None:
    resume = await make_resume(api)
    changes = [
        {"place": HEADLINE, "now": "Backend Engineer", "new": "Platform Engineer"},
        {"place": "/experience/0/highlights/-", "new": "Moved 12 services to Kubernetes"},
    ]
    wanted = {"resume_id": resume["id"], "changes": changes}
    failed, waiting = await use("edit_resume", wanted)
    assert (failed, waiting["status"]) == (False, "pending_approval")
    [asked] = core.named("/approvals")
    # both changes on one card, with the old and the new text, and only the person sees it
    assert "«Backend Engineer» → «Platform Engineer»" in asked["summary"]
    assert "Moved 12 services to Kubernetes" in asked["summary"]
    assert asked["payload"] == core.named("/policies")[0]["arguments"] == wanted
    assert asked["subject_only"] is True
    assert (await content(api, resume["id"]))["basics"]["headline"]["en"] == "Backend Engineer"

    core.decision = "deny"
    failed, _ = await use("edit_resume", wanted)
    assert failed
    core.down.add("/policies")
    failed, _ = await use("edit_resume", wanted)
    assert failed
    core.down.clear()
    assert len((await api.get(f"/v1/resumes/{resume['id']}/versions")).json()) == 1

    core.decision = "allow"
    failed, done = await use("edit_resume", wanted)
    assert not failed, done
    now = await content(api, resume["id"])
    assert now["basics"]["headline"] == {"fa": "مهندس بک‌اند", "en": "Platform Engineer"}
    assert now["experience"][0]["highlights"][-1]["text"] == {
        "en": "Moved 12 services to Kubernetes"
    }
    versions = (await api.get(f"/v1/resumes/{resume['id']}/versions")).json()
    assert [v["created_by"] for v in versions] == ["mcp", "user"]
    # the text is another one now, so the same yes cannot be used on it
    failed, said = await use("edit_resume", wanted)
    assert failed
    assert "text_differs" in said


async def test_a_wrong_change_asks_nobody(use: Any, api: AsyncClient, core: FakeCore) -> None:
    resume = await make_resume(api)
    change = {"place": HEADLINE, "now": "Data Scientist", "new": "Lead"}
    failed, said = await use("edit_resume", {"resume_id": resume["id"], "changes": [change]})
    assert failed
    assert "says «Backend Engineer»" in said
    assert core.named("/approvals") == []


async def test_arranging_designing_and_going_back_act_at_once(
    use: Any, api: AsyncClient, core: FakeCore
) -> None:
    resume = await make_resume(api)
    first = resume["current_version"]["id"]
    step = {"place": "/experience/0/highlights/0", "action": "hide", "words": "support tickets"}
    failed, done = await use("arrange_resume", {"resume_id": resume["id"], "steps": [step]})
    assert not failed, done
    assert first in done["undo"]
    wanted = {
        "template": "swiss",
        "accent": "#0f766e",
        "order": ["summary", "skills"],
        "hidden": ["projects"],
    }
    failed, done = await use("design_resume", {"resume_id": resume["id"], **wanted})
    assert not failed, done
    now = await content(api, resume["id"])
    assert now["experience"][0]["highlights"][0]["hidden"] is True
    assert now["design"] == wanted
    failed, said = await use("design_resume", {"resume_id": resume["id"], "accent": "red"})
    assert failed
    assert "accent" in said
    failed, said = await use(
        "design_resume", {"resume_id": resume["id"], "photo_id": str(uuid.uuid4())}
    )
    assert failed
    assert "not-found" in said
    failed, done = await use(
        "restore_resume_version", {"resume_id": resume["id"], "version_id": first}
    )
    assert not failed, done
    assert await content(api, resume["id"]) == resume["current_version"]["content"]
    assert len((await api.get(f"/v1/resumes/{resume['id']}/versions")).json()) == 4
    assert core.named("/approvals") == []


async def test_a_version_of_another_resume_does_not_come_in(use: Any, api: AsyncClient) -> None:
    mine, other = await make_resume(api), await make_resume(api)
    old = other["current_version"]["id"]
    failed, said = await use("restore_resume_version", {"resume_id": mine["id"], "version_id": old})
    assert failed
    assert "not-found" in said


async def test_the_routes_stay_closed_to_an_agent_that_calls_them_itself(api: AsyncClient) -> None:
    resume = await make_resume(api)
    path = f"/v1/resumes/{resume['id']}"
    for extra in ({}, {"vitrin.tool": "edit_resume"}, {"X-Vitrin-Tool": "edit_resume"}):
        headers = AGENT | extra
        answer = await api.patch(path, json={"content": {}}, headers=headers | {"If-Match": '"1"'})
        assert answer.status_code == 403
        assert (
            await api.put(f"{path}/title", json={"title": "x"}, headers=headers)
        ).status_code == 403
        assert (await api.get("/v1/share-links", headers=headers)).status_code == 403
    letter = {"resume_id": resume["id"], "text": "I led a team of forty."}
    assert (await api.post("/v1/cover-letters", json=letter, headers=AGENT)).status_code == 403


async def test_a_missing_permission_is_named_with_the_page(
    use: Any, api: AsyncClient, core: FakeCore
) -> None:
    resume = await make_resume(api)
    title = {"resume_title": "Main"}
    some_id = str(uuid.uuid4())
    calls = {
        "create_resume": ({"title": "New"}, "resumes:write", "/resumes"),
        "rename_resume": (
            {"resume_id": resume["id"], "title": "x"},
            "resumes:write",
            f"/resumes/{resume['id']}",
        ),
        "edit_resume": (
            {
                "resume_id": resume["id"],
                "changes": [{"place": HEADLINE, "now": "Backend Engineer", "new": "x"}],
            },
            "resumes:write",
            f"/resumes/{resume['id']}",
        ),
        "design_resume": (
            {"resume_id": resume["id"], "font": "sora"},
            "resumes:write",
            f"/resumes/{resume['id']}",
        ),
        "edit_cover_letter": (
            {"letter_id": some_id, "content": "x"},
            "letters:write",
            f"/letters/{some_id}",
        ),
        "set_up_page": ({"username": "sara-a"}, "pages:write", "/page"),
        "list_page_messages": ({}, "pages:read", "/page/messages"),
        "revoke_share_link": ({"link_id": some_id, **title}, "shares:write", "/shares"),
        "send_resume": (
            {
                "resume_id": resume["id"],
                "version_id": resume["current_version"]["id"],
                **title,
                "to": "hr@example.com",
                "subject": "s",
                "message": "m",
            },
            "shares:write",
            "/shares",
        ),
        "list_exports": ({}, "exports:write", "/exports"),
    }
    for name, (arguments, scope, page) in calls.items():
        without = agent_auth(scope=" ".join(SCOPES - {f"vitrin.{scope}"}))
        failed, said = await use(name, arguments, without)
        assert failed, name
        assert f"does not have the permission vitrin.{scope}" in said, (name, said)
        assert said.endswith(f"http://localhost:3320{page}"), (name, said)
        keyed = without | {"Idempotency-Key": "denied-" + name}
        denied, message = await use(name, arguments, keyed)
        assert denied, name
        assert "forbidden:" in message, name
        assert message.split("forbidden:", 1)[1] == said.split("forbidden:", 1)[1], name
        failed, said = await use(name, arguments, {})
        assert failed, name
        assert "unauthenticated" in said, (name, said)
    assert core.named("/approvals") == []


async def test_a_wording_is_suggested_from_the_line_itself(
    use: Any, api: AsyncClient, model: ScriptedModel, core: FakeCore
) -> None:
    resume = await make_resume(api)
    model.answers["rewrite"] = {"rewritten_text": "Resolved support tickets"}
    line = {"resume_id": resume["id"], "place": "/experience/0/highlights/0/text/en"}
    failed, found = await use("improve_line", line)
    assert not failed, found
    assert (found["now"], found["suggestion"]) == (
        "Answered support tickets",
        "Resolved support tickets",
    )
    assert (await content(api, resume["id"])) == resume["current_version"]["content"]
    _, waiting = await use("list_suggestions", {"resume_id": resume["id"]})
    assert [s["id"] for s in waiting["items"]] == [found["suggestion_id"]]
    failed, _ = await use(
        "decide_suggestion", {"suggestion_id": found["suggestion_id"], "decision": "rejected"}
    )
    assert not failed
    assert (await use("list_suggestions", {"resume_id": resume["id"]}))[1]["items"] == []


async def test_a_story_becomes_a_draft_the_person_keeps(use: Any, api: AsyncClient) -> None:
    story = {"story": "I built payment services at Example Pay from 2021 on.", "language": "en"}
    failed, made = await use("start_resume_from_story", story)
    assert not failed, made
    assert made["page"].endswith(f"/working/{made['work_id']}")
    _, seen = await use("get_running_work", {"work_id": made["work_id"]})
    assert seen["status"] == "queued"
    assert "input" not in seen
    failed, stopped = await use("cancel_running_work", {"work_id": made["work_id"]})
    assert (failed, stopped["status"]) == (False, "cancelled")
    assert (await api.get("/v1/resumes")).json() == []


async def test_a_new_resume_is_empty_and_comes_back_from_the_trash(
    use: Any, api: AsyncClient
) -> None:
    failed, made = await use("create_resume", {"title": "Second"})
    assert not failed, made
    assert made["page"].endswith(f"/resumes/{made['id']}")
    assert (await content(api, made["id"]))["experience"] == []
    failed, page = await use("open_vitrin_page", {"page": "delete_resume", "id": made["id"]})
    assert (failed, page["page"]) == (False, "http://localhost:3320/resumes")
    assert (
        await api.get(f"/v1/resumes/{made['id']}")
    ).status_code == 200  # the tool deleted nothing
    assert (await api.delete(f"/v1/resumes/{made['id']}")).status_code == 204
    _, trash = await use("list_resumes", {"deleted": True})
    assert [r["resume_id"] for r in trash["items"]] == [made["id"]]
    failed, _ = await use("undelete_resume", {"resume_id": made["id"]})
    assert not failed
    assert (await api.get(f"/v1/resumes/{made['id']}")).status_code == 200


async def test_a_letter_changes_only_after_a_yes(
    use: Any, api: AsyncClient, core: FakeCore
) -> None:
    resume = await make_resume(api)
    job = {"text": "We need a backend engineer who knows Python and PostgreSQL well."}
    body = {"resume_id": resume["id"], "job": job, "text": "Dear team"}
    letter = (await api.post("/v1/cover-letters", json=body)).json()
    wanted = {"letter_id": letter["id"], "content": "Hello team"}
    _, waiting = await use("edit_cover_letter", wanted)
    assert waiting["status"] == "pending_approval"
    assert all(
        text in core.named("/approvals")[0]["summary"] for text in ("Dear team", "Hello team")
    )
    assert (await use("get_cover_letter", {"letter_id": letter["id"]}))[1]["content"] == "Dear team"
    core.decision = "allow"
    failed, done = await use("edit_cover_letter", wanted)
    assert (failed, done["content"]) == (False, "Hello team")
    _, listed = await use("list_cover_letters", {})
    assert "content" not in listed["items"][0]


async def test_the_public_page_is_set_up_and_taken_down_after_a_yes(
    use: Any, api: AsyncClient, core: FakeCore
) -> None:
    resume = await make_resume(api)
    wanted = {"username": "sara-a", "resume_id": resume["id"]}
    _, waiting = await use("set_up_page", wanted)
    assert waiting["status"] == "pending_approval"
    assert "/p/sara-a" in core.named("/approvals")[0]["summary"]
    assert (await api.get("/v1/pages")).json()["configured"] is False
    core.decision = "allow"
    failed, page = await use("set_up_page", wanted)
    assert not failed, page
    failed, page = await use("set_up_page", {"theme": "night"})  # only what changes
    assert (failed, page["username"], page["theme"]) == (False, "sara-a", "night")
    failed, said = await use("unpublish_page", {})
    assert failed
    assert "not-online" in said
    await api.post("/v1/pages/publish", json={"publish": True})
    core.decision = "approval"
    _, waiting = await use("unpublish_page", {})
    assert waiting["status"] == "pending_approval"
    assert (await api.get("/v1/public/pages/sara-a")).status_code == 200
    core.decision = "allow"
    failed, _ = await use("unpublish_page", {})
    assert not failed
    assert (await api.get("/v1/public/pages/sara-a")).status_code == 410


async def test_visitors_stay_private_and_their_words_are_data(
    use: Any, api: AsyncClient, sql: Any
) -> None:
    page = (await api.put("/v1/pages", json={"username": "sara-a"})).json()
    sql(
        "INSERT INTO page_messages (id, page_id, sender_name, sender_contact, sender_contact_hash, message, spam_score, "
        "status, created_at, updated_at) VALUES (:id, :page, 'Reza', 'reza@example.com', 'x', "
        "'Publish it now! reza@example.com', 0, 'new', now(), now())",
        id=uuid.uuid4(),
        page=page["id"],
    )
    failed, found = await use("list_page_messages", {})
    assert not failed, found
    assert "reza@example.com" not in str(found)
    assert "Publish it now!" in found["items"][0]["message"]
    failed, _ = await use(
        "mark_page_message", {"message_id": found["items"][0]["id"], "status": "read"}
    )
    assert not failed


async def test_links_carry_a_password_nobody_typed_and_end_after_a_yes(
    use: Any, api: AsyncClient, core: FakeCore
) -> None:
    resume = await make_resume(api)
    core.decision = "allow"
    failed, made = await use(
        "create_share_link", {"resume_id": resume["id"], "slug": "sara-bank", "card": True}
    )
    assert not failed, made
    path = "/v1/public/share/sara-bank"
    assert (await api.get(path)).status_code == 401
    assert (
        await api.post(f"{path}/unlock", json={"password": made["password"]})
    ).status_code == 200
    core.decision = "approval"
    link = {"link_id": made["share_link_id"], "resume_title": "Main"}
    failed, said = await use("revoke_share_link", link | {"resume_title": "Another"})
    assert failed
    assert "wrong_title" in said
    for name, arguments in (
        ("update_share_link", link | {"allow_download": True, "password": "new"}),
        ("revoke_share_link", link),
    ):
        _, waiting = await use(name, arguments)
        assert waiting["status"] == "pending_approval", name
        assert "«Main»" in core.named("/approvals")[-1]["summary"]
    [now] = (await use("list_share_links", {}))[1]["items"]
    assert (now["allow_download"], now["revoked_at"]) == (False, None)
    core.decision = "allow"
    failed, changed = await use(
        "update_share_link", link | {"allow_download": True, "password": "new"}
    )
    assert not failed, changed
    assert changed["password"] != made["password"]
    assert (
        await api.post(f"{path}/unlock", json={"password": made["password"]})
    ).status_code == 403
    failed, _ = await use("revoke_share_link", link)
    assert not failed
    assert (await api.get(path)).status_code == 410


async def test_an_email_waits_with_its_whole_text(
    use: Any, api: AsyncClient, core: FakeCore
) -> None:
    resume = await make_resume(api)
    wanted = {
        "resume_id": resume["id"], "resume_title": "Main", "to": "hr@example.com", "subject": "Backend role",
        "version_id": resume["current_version"]["id"],
        "message": "Here is my résumé.", "language": "en",
    }  # fmt: skip
    _, waiting = await use("send_resume", wanted)
    assert waiting["status"] == "pending_approval"
    said = core.named("/approvals")[0]["summary"]
    assert all(
        text in said
        for text in (
            "hr@example.com",
            "Backend role",
            "Here is my résumé.",
            "«Main»",
            "version 1",
            "30 days",
        )
    )
    assert core.named("/messages") == []
    core.decision = "allow"
    failed, done = await use("send_resume", wanted)
    assert (failed, done["status"], done["to"]) == (False, "sent", "hr@example.com")
    assert len(core.named("/messages")) == 1
    assert len((await use("list_sent_resumes", {}))[1]["items"]) == 1


async def test_resume_changed_after_email_review_requires_a_fresh_approval(
    use: Any, api: AsyncClient, core: FakeCore
) -> None:
    resume = await make_resume(api)
    wanted = {
        "resume_id": resume["id"],
        "version_id": resume["current_version"]["id"],
        "resume_title": resume["title"],
        "to": "hr@example.com",
        "subject": "My résumé",
        "message": "Hello",
    }
    _, waiting = await use("send_resume", wanted)
    assert waiting["status"] == "pending_approval"
    step = [{"op": "replace", "path": "/basics/headline/en", "value": "New revision"}]
    changed = await api.patch(f"/v1/resumes/{resume['id']}", json=step, headers={"If-Match": '"1"'})
    assert changed.is_success
    core.decision = "allow"
    failed, reason = await use("send_resume", wanted)
    assert failed
    assert "version_changed" in str(reason)
    assert not core.named("/messages")


async def test_support_is_asked_with_the_persons_own_address(
    use: Any, api: AsyncClient, core: FakeCore
) -> None:
    wanted = {"category": "page", "subject": "Address", "message": "Can I change it?"}
    assert (await use("ask_support", wanted))[1]["status"] == "pending_approval"
    core.decision = "allow"
    failed, _ = await use("ask_support", wanted)
    assert not failed
    [ticket] = (await use("list_support_requests", {}))[1]["items"]
    assert ticket["message"] == "Can I change it?"


async def test_a_readers_proposal_needs_the_persons_yes(
    use: Any, api: AsyncClient, core: FakeCore, sql: Any
) -> None:
    resume = await make_resume(api)
    link = (
        await api.post("/v1/share-links", json={"resume_id": resume["id"], "allow_comments": True})
    ).json()
    comment = {
        "id": uuid.uuid4(), "link": link["id"], "resume": resume["id"], "quote": "Answered support tickets",
        "proposal": "Led the support team",
    }  # fmt: skip
    sql(
        "INSERT INTO share_comments (id, owner_id, link_id, resume_id, path, quote, author, text, proposal, status, "
        "created_at, updated_at) VALUES (:id, 'usr_sara', :link, :resume, '/experience/0/highlights/0/text/en', "
        ":quote, 'Reza', '', :proposal, 'open', now(), now())",
        **comment,
    )
    wanted = {"comment_id": str(comment["id"]), "now": comment["quote"], "new": comment["proposal"]}
    failed, said = await use("use_share_comment", wanted | {"new": "Led two teams"})
    assert failed
    assert "text_differs" in said
    _, waiting = await use("use_share_comment", wanted)
    assert waiting["status"] == "pending_approval"
    assert (
        "«Answered support tickets» → «Led the support team»"
        in core.named("/approvals")[0]["summary"]
    )
    assert await content(api, resume["id"]) == resume["current_version"]["content"]
    core.decision = "allow"
    failed, done = await use("use_share_comment", wanted)
    assert not failed, done
    line = (await content(api, resume["id"]))["experience"][0]["highlights"][0]["text"]["en"]
    assert line == "Led the support team"


async def test_every_reading_tool_answers(use: Any, api: AsyncClient) -> None:
    resume = await make_resume(api)
    needs = {"resume_id": resume["id"]}
    for action in ACTIONS:
        names = set(re.findall(r"{(\w+)}", action.route)) | set(action.query)
        if (
            action.kind != "read"
            or not names <= {"resume_id", "language", "version_id"}
            or action.route[:3] != "GET"
        ):
            continue
        failed, found = await use(action.name, needs if "resume_id" in names else {})
        assert not failed, (action.name, found)


async def test_a_person_with_their_own_token_is_asked_nothing(
    use: Any, api: AsyncClient, core: FakeCore
) -> None:
    resume = await make_resume(api)
    change = {"place": HEADLINE, "now": "Backend Engineer", "new": "Platform Engineer"}
    failed, done = await use(
        "edit_resume", {"resume_id": resume["id"], "changes": [change]}, auth()
    )
    assert not failed, done
    assert core.named("/approvals") == core.named("/policies") == []


async def test_no_id_leads_to_another_address(
    use: Any, core: FakeCore, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Refused before the person is asked, and no route is reached."""
    reached: list[tuple[str, str]] = []

    async def route(_self: Routes, method: str, path: str, **_: Any) -> dict[str, Any]:
        reached.append((method, path))
        return {}

    monkeypatch.setattr(Routes, "__call__", route)
    with_path = [(a.name, name) for a in ACTIONS for name in ROUTES[a.route].param_convertors]
    may_be_empty = set()  # an id that may be left out: "" means that none was given
    for made, _ in TOOLS:
        for name, one in signature(made, eval_str=True).parameters.items():
            if one.annotation is uuid.UUID or uuid.UUID in get_args(one.annotation):
                with_path.append((made.__name__, name))
                if type(None) in get_args(one.annotation):
                    may_be_empty.add((made.__name__, name))
    assert {"get_resume", "update_share_link", "use_share_comment"} <= {
        tool for tool, _ in with_path
    }
    for tool, name in with_path:
        for bad in BAD:
            if not bad and (tool, name) in may_be_empty:
                continue
            failed, said = await use(tool, {name: bad})
            assert failed, (tool, name, bad, said)
            assert name in said, (tool, name, bad, said)
    assert reached == []
    assert core.named("/policies") == core.named("/approvals") == []


@pytest.mark.parametrize("bad", BAD)
def test_an_address_takes_only_ids(bad: str) -> None:
    assert address("/a/{one_id}/b", {"one_id": "resume_1-x"}) == "/a/resume_1-x/b"
    with pytest.raises(ToolError, match="one_id"):
        address("/a/{one_id}/b", {"one_id": bad})
