"""Verify private data and per-record decisions on the real Vitrin MCP, API and database."""

import uuid
from typing import Any

import pytest
from api_doubles import AGENT_SCOPES, FakeCore, agent_auth
from httpx import AsyncClient
from vitrin_api.mcp import actions

pytestmark = pytest.mark.integration


async def pending(api: AsyncClient, sql: Any, use: Any) -> dict[str, Any]:
    created = (
        await api.post(
            "/v1/facts",
            json={
                "type": "project",
                "payload": {"title": "برنامه نمونه", "year": "2026"},
                "evidence_ref": "private-do-not-disclose",
            },
        )
    ).json()
    sql("UPDATE facts SET status = 'pending', confirmed_at = NULL WHERE id = :i", i=created["id"])
    failed, listing = await use("list_career_facts", {"status_filter": "pending"})
    assert not failed
    assert "private-do-not-disclose" not in str(listing)
    row = next(it for it in listing["items"] if it["fact_id"] == created["id"])
    assert row["expected_text"] == '{"title":"برنامه نمونه","year":"2026"}'
    return {key: row[key] for key in ("fact_id", "expected_text", "version")}


async def test_scope_and_signed_in_only_for_all_eleven(
    api: AsyncClient,
    use: Any,
    core: FakeCore,
    sql: Any,
) -> None:
    fact = await pending(api, sql, use)
    tools = {a.name: a for a in actions.ACTIONS if a.scope in actions.PERSONAL}
    assert len(tools) == 11
    data = {
        "get_import": {"import_id": str(uuid.uuid4())},
        "get_import_status": {"task_id": str(uuid.uuid4())},
        "add_career_fact": {"type": "skill", "payload": {"name": "Python"}},
        "edit_career_fact": fact | {"payload": {"title": "New"}},
        "confirm_career_fact": fact,
        "add_glossary_term": {"fa": "معمار", "en": "Architect"},
        "import_resume_text": {"text": "I studied architecture."},
    }
    for name, act in tools.items():
        args = data.get(name, {})
        for scope in [
            act.scope,
            *(["vitrin.facts:read"] if name in ("edit_career_fact", "confirm_career_fact") else []),
        ]:
            reduced = " ".join(set(AGENT_SCOPES.split()) - {scope})
            failed, message = await use(name, args, agent_auth(scope=reduced))
            assert failed, name
            assert "forbidden" in message, (name, message)
            assert scope in message, (name, message)
        failed, message = await use(name, args, {})
        assert failed
        assert "unauthenticated" in message
        if act.kind == "critical":
            failed, waiting = await use(name, args)
            assert not failed, (name, waiting)
            assert waiting["status"] == "pending_approval", (name, waiting)
            request = core.named("/approvals")[-1]
            assert request["payload"] == args
            assert request["subject_only"] is True
            assert request["action"] == "vitrin." + name
            assert core.named("/policies")[-1]["arguments"] == args
    assert len(core.named("/approvals")) == 5
    assert (await api.get("/v1/imports")).json() == []
    assert (await api.get("/v1/glossary")).json() == []
    [row] = (await api.get("/v1/facts")).json()
    assert row["status"] == "pending"
    assert row["payload"]["year"] == "2026"


@pytest.mark.parametrize("action", ["edit_career_fact", "confirm_career_fact"])
async def test_private_exact_and_stale_fact(
    action: str, api: AsyncClient, use: Any, core: FakeCore, sql: Any
) -> None:
    wanted = await pending(api, sql, use)
    if action == "edit_career_fact":
        wanted["payload"] = {"title": "Only if current"}
    uri = "/v1/facts/" + wanted["fact_id"]
    other = agent_auth("someone_else")
    failed, listing = await use("list_career_facts", {}, other)
    assert not failed
    assert listing["items"] == []
    assert (await use(action, wanted, other))[0]
    for key in ("fact_id", "expected_text", "version"):
        assert (await use(action, {k: v for k, v in wanted.items() if k != key}))[0]
        assert (await use(action, wanted | {key: str(uuid.uuid4())}))[0]
    assert not core.named("/approvals")
    assert (await use(action, wanted))[1]["status"] == "pending_approval"
    [asked] = core.named("/approvals")
    assert all(wanted[k] in asked["summary"] for k in ("fact_id", "expected_text", "version"))
    core.decision = "allow"
    assert (await api.patch(uri, json={"payload": {"title": "Owner corrected"}})).status_code == 200
    failed, message = await use(action, wanted)
    assert failed
    assert "stale-fact" in message
    assert (
        await api.patch(uri, json={"payload": {"title": "برنامه نمونه", "year": "2026"}})
    ).status_code == 200
    failed, message = await use(action, wanted)
    assert failed
    assert "stale-fact" in message
    assert len(core.named("/approvals")) == 1
    [row] = (await api.get("/v1/facts")).json()
    assert row["status"] == "pending"
    assert row["payload"]["year"] == "2026"


@pytest.mark.parametrize("action", ["edit_career_fact", "confirm_career_fact"])
async def test_change_between_review_and_execution_is_blocked(
    action: str,
    api: AsyncClient,
    use: Any,
    core: FakeCore,
    sql: Any,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    wanted = await pending(api, sql, use)
    if action == "edit_career_fact":
        wanted["payload"] = {"title": "Stale replacement"}
    assert (await use(action, wanted))[1]["status"] == "pending_approval"
    core.decision = "allow"
    original = actions.approved

    async def after_review(ctx: Any, tool: str, summary: str) -> dict[str, Any] | None:
        result = await original(ctx, tool, summary)
        assert result is None
        response = await api.patch(
            "/v1/facts/" + wanted["fact_id"], json={"payload": {"title": "Signed-in edit"}}
        )
        assert response.status_code == 200
        return result

    monkeypatch.setattr(actions, "approved", after_review)
    failed, reason = await use(action, wanted)
    assert failed
    assert "stale-fact" in reason
    [row] = (await api.get("/v1/facts")).json()
    assert row["status"] == "pending"
    assert row["payload"] == {"title": "Signed-in edit"}


async def test_import_only_queues_text_for_owner_review(
    api: AsyncClient, use: Any, core: FakeCore, sql: Any
) -> None:
    core.decision = "allow"
    failed, result = await use(
        "import_resume_text", {"text": "I built a Python app for a design firm."}
    )
    assert not failed
    assert result["kind"] == "text"
    other = agent_auth("usr_ali")
    assert (await use("list_imports", {}, other))[1]["items"] == []
    for tool, args in (
        ("get_import", {"import_id": result["id"]}),
        ("get_import_status", {"task_id": result["task_id"]}),
    ):
        assert (await use(tool, args, other))[0]
        failed, row = await use(tool, args)
        assert not failed
        assert row["id"] == result["id"]
        assert not {"error", "conflicts", "extraction", "facts"} & row.keys()
    assert (await api.get("/v1/facts")).json() == []
    assert (
        await api.post("/v1/imports/" + result["id"] + "/apply", headers=agent_auth(), json={})
    ).status_code == 403
    assert (
        await api.post(
            "/v1/facts/bulk-confirm", headers=agent_auth(), json={"fact_ids": [str(uuid.uuid4())]}
        )
    ).status_code == 403


async def test_invalid_proposals_stop_before_the_decision(
    api: AsyncClient, use: Any, core: FakeCore, sql: Any
) -> None:
    target = await pending(api, sql, use)
    for action, given in (
        ("add_career_fact", {"type": "skill", "payload": {}}),
        ("add_career_fact", {"type": "skill", "payload": {"name": " "}}),
        ("add_career_fact", {"type": "skill", "payload": {"name": "A"}, "provenance": "manual"}),
        ("edit_career_fact", target | {"payload": {"year": "2026"}}),
        ("edit_career_fact", target | {"payload": {"title": "New"}, "evidence_ref": "extra"}),
        ("confirm_career_fact", target | {"fact_ids": [str(uuid.uuid4())]}),
        ("confirm_career_fact", target | {"approved": True}),
        ("add_glossary_term", {"fa": "شغل", "en": "Job", "owner": "other"}),
        ("import_resume_text", {"text": "An example", "file_id": "ignored"}),
    ):
        assert (await use(action, given))[0], action
    assert not core.named("/policies")
    assert not core.named("/approvals")
    assert (await api.get("/v1/imports")).json() == []
    assert (await api.get("/v1/glossary")).json() == []
    [row] = (await api.get("/v1/facts")).json()
    assert row["status"] == "pending"
    assert row["payload"] == {"title": "برنامه نمونه", "year": "2026"}


@pytest.mark.parametrize("action", ["edit_career_fact", "confirm_career_fact"])
async def test_duplicate_requires_both_current_permissions(
    action: str, api: AsyncClient, use: Any, core: FakeCore, sql: Any
) -> None:
    target = await pending(api, sql, use)
    if action == "edit_career_fact":
        target["payload"] = {"title": "Example"}
    core.decision = "allow"
    key = {"Idempotency-Key": uuid.uuid4().hex}
    full = agent_auth(scope=AGENT_SCOPES) | key
    failed, stored = await use(action, target, full)
    assert not failed
    for omitted in ["vitrin.facts:read", "vitrin.facts:write"]:
        reduced = agent_auth(scope=" ".join(set(AGENT_SCOPES.split()) - {omitted})) | key
        denied, message = await use(action, target, reduced)
        assert denied
        assert "forbidden" in message
        assert omitted in message
    assert await use(action, target, full) == (False, stored)
    assert len(core.named("/policies")) == 1
