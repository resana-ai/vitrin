"""The MCP tools of the manifest at ``/mcp/``: the same token, the same rows, and approval for what goes out."""

import asyncio
import json
import uuid
from typing import Any

import pytest
from api_doubles import JOB, MANIFEST, REGISTERED, FakeCore, agent_auth, auth, make_resume, mcp
from fastapi import FastAPI
from httpx import AsyncClient
from model_double import ScriptedModel
from vitrin_api.main import create_app
from vitrin_api.mcp.server import TOOLS
from vitrin_api.services import jobs

pytestmark = pytest.mark.integration


async def use(
    call: Any, name: str, arguments: dict[str, Any], headers: dict[str, str]
) -> tuple[bool, Any]:
    response = await call("tools/call", {"name": name, "arguments": arguments}, headers)
    assert response.status_code == 200, response.text
    result = response.json()["result"]
    text = result["content"][0]["text"]
    return bool(result.get("isError")), text if result.get("isError") else json.loads(text)


@pytest.mark.parametrize("flag", [None, "false", "unknown"])
async def test_default_server_only_offers_registered_tools(
    app: FastAPI, monkeypatch: pytest.MonkeyPatch, flag: str | None
) -> None:
    if flag is None:
        monkeypatch.delenv("VITRIN_EXTENDED_MCP", raising=False)
    else:
        monkeypatch.setenv("VITRIN_EXTENDED_MCP", flag)
    async with mcp(create_app()) as call:
        listed = (await call("tools/list", {}, auth())).json()["result"]["tools"]
        names = {tool["name"] for tool in listed}
        assert REGISTERED == MANIFEST
        if flag is None:
            assert names == set(REGISTERED["tools"])
            return
        assert names == {f.__name__ for f, _ in TOOLS}
        response = await call(
            "tools/call", {"name": "list_support_requests", "arguments": {}}, agent_auth()
        )
        body = response.json()
        assert "error" in body or body["result"]["isError"]


async def test_the_tools_are_the_manifests(app: FastAPI) -> None:
    async with mcp(app) as call:
        listed = (await call("tools/list", {}, auth())).json()["result"]["tools"]
    declared = MANIFEST["tools"]
    assert {t["name"] for t in listed} == set(declared)
    outward = {name for name, risk in declared.items() if risk == "outward"}
    assert outward == {
        "publish_page", "unpublish_page", "set_up_page", "show_badges", "create_share_link", "update_share_link",
        "revoke_share_link", "send_resume", "hand_over_export", "ask_support",
    }  # fmt: skip
    critical = {name for name, risk in declared.items() if risk == "critical"}
    assert critical == {
        "edit_resume",
        "edit_cover_letter",
        "use_share_comment",
        "add_career_fact",
        "edit_career_fact",
        "confirm_career_fact",
        "add_glossary_term",
        "import_resume_text",
    }
    assert {t["name"] for t in listed if t["annotations"]["destructiveHint"]} == critical
    # Core shows these calls and their approval to the person alone
    private_reads = {
        "list_career_facts",
        "list_milestones",
        "list_glossary",
        "list_imports",
        "get_import",
        "get_import_status",
    }
    private = {t["name"] for t in listed if (t.get("_meta") or {}).get("ai.resana/subject-only")}
    assert private == outward | critical | private_reads
    assert {t["name"] for t in listed if t["annotations"]["readOnlyHint"]} == {
        name for name, risk in declared.items() if risk == "read"
    }
    assert {t["name"] for t in listed if t["annotations"]["openWorldHint"]} == outward
    for tool in listed:
        assert (
            not {"user_id", "owner_id", "confirmed", "password_hash", "email"}
            & tool["inputSchema"]["properties"].keys()
        )


async def test_a_tool_needs_a_token_a_scope_and_the_owner(app: FastAPI, api: AsyncClient) -> None:
    resume = await make_resume(api)
    async with mcp(app) as call:
        for headers, word in (
            ({}, "unauthenticated"),
            ({"Authorization": "Bearer nonsense"}, "unauthenticated"),
            (auth(scope="vitrin.pages:read"), "forbidden"),
            (auth(token_type="service"), "forbidden"),
        ):
            failed, text = await use(call, "list_resumes", {}, headers)
            assert failed
            assert word in text
        failed, text = await use(
            call, "analyze_resume", {"resume_id": resume["id"]}, auth("usr_reza")
        )
        assert failed
        assert "not-found" in text
        failed, listed = await use(call, "list_resumes", {}, agent_auth("usr_reza"))
        assert (failed, listed["items"]) == (False, [])


async def test_the_workspace_search_finds_the_persons_resumes(
    app: FastAPI, api: AsyncClient
) -> None:
    resume = await make_resume(api)
    named = {"title": "رزومهٔ شركت‌هاي نمونه ۱۲"}
    renamed = await api.put(f"/v1/resumes/{resume['id']}/title", json=named, headers=auth())
    assert renamed.status_code == 200, renamed.text
    async with mcp(app) as call:
        for typed in ("شرکتهای نمونه", "شرکت‌های", "نمونه 12"):
            _, found = await use(call, "search_records", {"q": typed}, agent_auth())
            assert (found["total"], [i["id"] for i in found["items"]]) == (1, [resume["id"]]), typed
            assert set(found["items"][0]) == {"id", "kind", "title", "note", "url"}
            assert found["items"][0]["url"].endswith(f"/resumes/{resume['id']}")
        for q, headers in (
            ("نمونه", agent_auth("usr_reza")),
            ("نمونه", auth(scope="vitrin.pages:read")),
            ("؟!", agent_auth()),
        ):
            failed, found = await use(call, "search_records", {"q": q}, headers)
            assert (failed, found) == (False, {"total": 0, "items": []})


async def test_workspace_cursor_stays_within_visible_resumes(
    app: FastAPI, api: AsyncClient
) -> None:
    expected = set()
    for n in range(3):
        created = await api.post("/v1/resumes", json={"title": f"Archive {n}"})
        expected.add(created.json()["id"])
    args = {"q": "archive", "limit": 2}
    async with mcp(app) as call:
        _, first = await use(call, "search_records", args, agent_auth())
        rest = {**args, "cursor": first["next_cursor"]}
        _, other = await use(call, "search_records", rest, agent_auth("usr_other"))
        assert other == {"total": 0, "items": []}
        _, last = await use(call, "search_records", rest, agent_auth())
        assert first["total"] == last["total"] == 3
        assert len(last["items"]) == 1
        assert not last.get("next_cursor")
        assert {item["id"] for item in first["items"] + last["items"]} == expected
        error, _ = await use(call, "search_records", {**args, "cursor": "!!!"}, agent_auth())
        assert error


async def test_an_agent_reads_tailors_and_exports(
    app: FastAPI, api: AsyncClient, model: ScriptedModel
) -> None:
    resume = await make_resume(api)
    async with mcp(app) as call:
        me = agent_auth()
        _, analysis = await use(
            call, "analyze_resume", {"resume_id": resume["id"], "target_job": {"text": JOB}}, me
        )
        assert analysis["coverage"]["missing"] == ["Kubernetes"]
        _, tailored = await use(
            call, "tailor_resume", {"resume_id": resume["id"], "job": {"text": JOB}}, me
        )
        assert tailored["status"] == "ready"
        _, listed = await use(call, "list_resumes", {"kind": "variant"}, me)
        assert [i["resume_id"] for i in listed["items"]] == [tailored["variant_id"]]
        _, first = await use(call, "list_resumes", {"limit": 1}, me)
        _, second = await use(
            call, "list_resumes", {"limit": 1, "cursor": first["next_cursor"]}, me
        )
        assert {first["items"][0]["resume_id"], second["items"][0]["resume_id"]} == {
            resume["id"],
            tailored["variant_id"],
        }
        assert second["next_cursor"] is None
        _, export = await use(
            call, "export_resume", {"resume_id": tailored["variant_id"], "format": "txt"}, me
        )
        assert export["url"]
        arguments = {"resume_id": resume["id"], "tailoring_id": tailored["tailoring_id"]}
        failed, waits = await use(call, "create_cover_letter", arguments, me)
        assert (failed, waits["status"]) == (False, "not_written")
        assert "ai-unavailable" in waits["why"]
        model.answers["cover_letter"] = {
            "content": "Dear team, I built payment services with Python."
        }
        _, letter = await use(call, "create_cover_letter", arguments, me)
        assert letter["body"].endswith("Sara Ahmadi")
        failed, text = await use(
            call,
            "tailor_resume",
            {"resume_id": resume["id"], "job": {"url": "https://jobs.example.com/1"}},
            me,
        )
        assert failed
        assert "job-fetch-blocked" in text


async def test_a_slow_letter_comes_with_the_next_call_and_is_written_once(
    app: FastAPI, api: AsyncClient, model: ScriptedModel, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Core ends a tool call after 30 seconds, and a free model may need longer."""
    resume = await make_resume(api)
    free, answer = asyncio.Event(), model.complete
    model.answers["requirements"] = {"requirements": []}
    model.answers["cover_letter"] = {"content": "Dear team, I built payment services with Python."}

    async def slowly(messages: list[dict[str, str]], *, task: str) -> str:
        await free.wait()
        return await answer(messages, task=task)

    monkeypatch.setattr(model, "complete", slowly)
    monkeypatch.setattr(jobs, "AGENT_WAITS", 0.05)
    given = {"resume_id": resume["id"], "job": {"text": JOB}}
    async with mcp(app) as call:
        for _ in range(2):
            failed, said = await use(call, "create_cover_letter", given, agent_auth())
            assert (failed, said["status"]) == (False, "working")
        assert (await api.get("/v1/cover-letters")).json() == []
        free.set()
        await asyncio.gather(*jobs._here)
        _, letter = await use(call, "create_cover_letter", given, agent_auth())
        [kept] = (await api.get("/v1/cover-letters")).json()
        assert kept["id"] == letter["cover_letter_id"]
        # it was handed over, so asking once more means another letter
        monkeypatch.setattr(jobs, "AGENT_WAITS", 20)
        _, other = await use(call, "create_cover_letter", given, agent_auth())
        assert other["cover_letter_id"] != letter["cover_letter_id"]


async def test_a_model_that_fails_or_never_answers_loses_nothing(
    app: FastAPI, api: AsyncClient, model: ScriptedModel, monkeypatch: pytest.MonkeyPatch
) -> None:
    """The row is there before the model is asked, once, with the person's values; the same call starts it again."""
    resume = await make_resume(api)
    given = {"resume_id": resume["id"], "job": {"text": JOB}, "tone": "friendly"}

    async def kept() -> dict[str, Any]:
        [listed] = (await api.get("/v1/ai/tasks")).json()
        task = (await api.get(f"/v1/ai/tasks/{listed['id']}")).json()
        assert (task["input"]["tone"], task["input"]["job"]["text"]) == ("friendly", JOB)
        return dict(task)

    async with mcp(app) as call:
        for _ in range(2):  # no answer is scripted: the model is down
            failed, said = await use(call, "create_cover_letter", given, agent_auth())
            assert (failed, said["status"]) == (False, "not_written")
            assert said["why"].startswith("ai-unavailable")
            assert said["page"].endswith(f"/working/{(await kept())['id']}")
        silent, answer = asyncio.Event(), model.complete

        async def never(messages: list[dict[str, str]], *, task: str) -> str:
            await silent.wait()
            return await answer(messages, task=task)

        monkeypatch.setattr(model, "complete", never)
        monkeypatch.setattr(jobs, "AGENT_WAITS", 0.05)
        failed, said = await use(call, "create_cover_letter", given, agent_auth())
        assert (failed, said["status"], said["work_id"]) == (False, "working", (await kept())["id"])
        model.answers["requirements"] = {"requirements": []}
        model.answers["cover_letter"] = {
            "content": "Dear team, I built payment services with Python."
        }
        silent.set()
        await asyncio.gather(*jobs._here)
        _, letter = await use(call, "create_cover_letter", given, agent_auth())
        [row] = (await api.get("/v1/cover-letters")).json()
        assert (row["id"], (await kept())["id"]) == (letter["cover_letter_id"], said["work_id"])


async def test_the_same_key_acts_once_and_brings_the_same_answer(
    app: FastAPI, api: AsyncClient, core: FakeCore, sql: Any
) -> None:
    """Core sends the key again when nobody knows how the first call ended."""
    resume = await make_resume(api)
    core.decision = "allow"
    async with mcp(app) as call:
        me = agent_auth() | {"Idempotency-Key": "run_1:call_1"}
        given = {"resume_id": resume["id"], "expires_in_days": 7}
        _, first = await use(call, "create_share_link", given, me)
        _, again = await use(call, "create_share_link", given, me)
        assert again == first
        assert len((await api.get("/v1/share-links")).json()) == 1
        failed, said = await use(call, "create_share_link", given | {"expires_in_days": 8}, me)
        assert failed
        assert "key_used" in said
        assert first["url"] not in str(sql("SELECT answer FROM agent_calls"))
        # what only waits for the yes did nothing: the same key acts after it
        core.decision = "approval"
        later = agent_auth() | {"Idempotency-Key": "run_1:call_2"}
        _, waits = await use(call, "create_share_link", given, later)
        assert waits["status"] == "pending_approval"
        core.decision = "allow"
        for _ in range(2):
            await use(call, "create_share_link", given, later)
        assert len((await api.get("/v1/share-links")).json()) == 2


async def test_publishing_by_an_agent_waits_for_the_person(
    app: FastAPI, api: AsyncClient, core: FakeCore
) -> None:
    resume = await make_resume(api)
    page = (
        await api.put("/v1/pages", json={"username": "sara-a", "resume_id": resume["id"]})
    ).json()
    async with mcp(app) as call:
        arguments = {"page_id": page["id"], "visibility": "public"}
        failed, answer = await use(call, "publish_page", arguments, agent_auth())
        assert (failed, answer["status"]) == (False, "pending_approval")
        assert (await api.get("/v1/public/pages/sara-a")).status_code == 404
        asked = core.named("/approvals")[0]
        assert (asked["subject"], asked["action"], asked["agent"]) == (
            "usr_sara",
            "vitrin.publish_page",
            "rahyar",
        )
        # what the person approves and what Core is asked about are the arguments as they came, without defaults
        assert asked["payload"] == core.named("/policies")[0]["arguments"] == arguments
        failed, text = await use(
            call, "publish_page", {**arguments, "version_id": str(uuid.uuid4())}, agent_auth()
        )
        assert failed
        assert "version-conflict" in text

        core.decision = "allow"
        failed, text = await use(call, "publish_page", arguments, agent_auth(org_id=None))
        assert failed  # Core's rules belong to a workspace: without one nothing is allowed
        assert "name the organization" in text
        core.decision = "deny"
        failed, text = await use(call, "publish_page", arguments, agent_auth())
        assert failed
        core.down.add("/policies")
        failed, text = await use(call, "publish_page", arguments, agent_auth())
        assert failed
        assert "unavailable" in text
        core.down.clear()
        assert (await api.get("/v1/public/pages/sara-a")).status_code == 404

        core.decision = "allow"
        _, answer = await use(call, "publish_page", arguments, agent_auth())
        assert answer["status"] == "published"
        assert (await api.get("/v1/public/pages/sara-a")).status_code == 200
        # another person's page is missing before anyone is asked
        before = len(core.named("/policies"))
        failed, text = await use(call, "publish_page", arguments, agent_auth("usr_reza"))
        assert failed
        assert len(core.named("/policies")) == before


async def test_a_share_link_by_an_agent(
    app: FastAPI, api: AsyncClient, core: FakeCore, sql
) -> None:
    resume = await make_resume(api)
    async with mcp(app) as call:
        arguments = {"resume_id": resume["id"], "purpose": "Example Bank"}
        _, answer = await use(call, "create_share_link", arguments, agent_auth())
        assert answer["status"] == "pending_approval"
        assert sql("SELECT count(*) FROM share_links").scalar() == 0
        core.decision = "allow"
        _, answer = await use(call, "create_share_link", arguments, agent_auth())
        secret = answer["url"].rsplit("/", 1)[-1]
        assert (await api.get(f"/v1/public/share/{secret}")).status_code == 200
        # the person acting for themselves is not asked
        core.decision = "deny"
        failed, _ = await use(call, "create_share_link", arguments, auth())
        assert not failed
