"""Every tool of the manifest is called once with valid values, against the real routes and the real database.

A tool that names a route that does not exist, or sends it a value it does not take, fails here.
"""

import copy
import json
import uuid
from typing import Any

import httpx
import pytest
from api_doubles import AGENT_SCOPES, CONTENT, JOB, MANIFEST, FakeCore, agent_auth, make_resume
from httpx import AsyncClient
from model_double import ScriptedModel
from vitrin_api import consumer
from vitrin_api.mcp.actions import ACTIONS, MANUAL_SCOPES, scope_of
from vitrin_api.mcp.once import ALSO_REQUIRED
from vitrin_api.services import partners

pytestmark = pytest.mark.integration
TOOLS: dict[str, str] = MANIFEST["tools"]
OPENING = "0b1f6f3e-6f5b-4d47-9a52-6f2d8f0c1a11"
LINE = "/experience/0/highlights/0/text/en"
COPIES = 205  # more than one page of a route, which are 20 to 200 rows long
COPY = """
INSERT INTO {table} SELECT (jsonb_populate_record(CAST(NULL AS {table}),
    to_jsonb(r) || CAST(:over AS jsonb) || jsonb_build_object('id', gen_random_uuid(){unique}))).*
FROM (SELECT * FROM {table} WHERE {which} LIMIT 1) r, generate_series(1, :copies) AS n
"""


async def test_every_tool_of_the_manifest_works_with_valid_values(
    use: Any, api: AsyncClient, core: FakeCore, model: ScriptedModel, sessions: Any, sql: Any,
    monkeypatch: pytest.MonkeyPatch,
) -> None:  # fmt: skip
    core.decision = "allow"  # what Core answers once the person said yes
    model.answers |= {
        "requirements": {"requirements": []},
        "rewrite": {"rewritten_text": "Resolved support tickets"},
        "translate": {"translated_text": "Payments engineer"},
        "cover_letter": {"content": "Dear team, I built payment services with Python."},
    }
    called: set[str] = set()
    replayed: set[str] = set()
    reviewed: set[str] = set()
    scopes = MANUAL_SCOPES | {action.name: scope_of(action) for action in ACTIONS}
    # Compare PostgreSQL row identities rather than including applicant records in test output.
    # A repeated UPDATE changes the row version even if the values happen to be equal.
    versions = sql("""
        SELECT string_agg(format('SELECT tableoid, ctid::text, xmin::text FROM %I', tablename), ' UNION ALL ')
        FROM pg_tables WHERE schemaname = 'public'
    """).scalar_one()

    def database_state() -> tuple[Any, int, int]:
        return frozenset(sql(versions)), len(core.calls), len(model.asked)

    async def without_grant(name: str, args: dict[str, Any]) -> None:
        """Exercise the actual handler before a retry key exists, omitting only one grant."""
        saved = database_state()
        required = [scopes[name]]
        if name in ALSO_REQUIRED:
            required.append(ALSO_REQUIRED[name])
        for omitted in required:
            reduced = " ".join(set(AGENT_SCOPES.split()) - {omitted})
            denied, result = await use(name, args, agent_auth(scope=reduced))
            if name == "search_records":  # federated search omits sources the user cannot see
                assert not denied
                assert result == {"items": [], "total": 0}
            else:
                assert denied, (name, omitted)
                assert "forbidden" in result, (name, omitted)
                assert omitted in result, (name, omitted)
        assert database_state() == saved, name

    async def before_allow(name: str, args: dict[str, Any], headers: dict[str, str]) -> None:
        """Wait for an exact personal decision, then refuse it. Neither state may perform the action."""
        rows, first_call, model_calls = database_state()
        decisions = len(core.named("/approvals"))
        try:
            core.decision = "approval"
            failed, waiting = await use(name, args, headers)
            assert not failed, name
            assert waiting["status"] == "pending_approval", name
            [request] = core.named("/approvals")[decisions:]
            assert request["action"] == f"vitrin.{name}"
            assert request["subject"] == "usr_sara"
            assert request["subject_only"] is True
            assert request["payload"] == core.named("/policies")[-1]["arguments"] == args
            assert request["summary"].strip(), name
            assert frozenset(sql(versions)) == rows, name

            core.decision = "deny"
            failed, refusal = await use(name, args, headers)
            assert failed, name
            assert "forbidden" in refusal, name
            assert len(core.named("/approvals")) == decisions + 1, name
            assert frozenset(sql(versions)) == rows, name
            assert len(model.asked) == model_calls, name
            assert all(
                method == "GET" or path in {"/policies/check", "/approvals"}
                for method, path, _ in core.calls[first_call:]
            ), name
            reviewed.add(name)
        finally:
            core.decision = "allow"

    async def do(name: str, given: dict[str, Any] | None = None, **more: Any) -> dict[str, Any]:
        args = (given or {}) | more
        headers = agent_auth(scope=AGENT_SCOPES)
        if name not in called and name in scopes:
            await without_grant(name, args)
        if TOOLS[name] != "read":
            headers["Idempotency-Key"] = uuid.uuid4().hex
        if TOOLS[name] in {"outward", "critical"}:
            await before_allow(name, args, headers)
        failed, answer = await use(name, args, headers)
        assert not failed, f"{name}: {answer}"
        assert answer.get("status") != "pending_approval", (name, answer)
        if TOOLS[name] != "read":
            saved = database_state()
            assert await use(name, args, headers) == (False, answer), name
            narrowed = agent_auth(scope="openid") | {"Idempotency-Key": headers["Idempotency-Key"]}
            denied, reply = await use(name, args, narrowed)
            assert denied, name
            assert "forbidden" in reply, name
            if secondary := ALSO_REQUIRED.get(name):
                scope = " ".join(set(AGENT_SCOPES.split()) - {secondary})
                partial = agent_auth(scope=scope) | {"Idempotency-Key": headers["Idempotency-Key"]}
                denied, reply = await use(name, args, partial)
                assert denied, name
                assert secondary in reply, name
            assert database_state() == saved, name
            replayed.add(name)
        called.add(name)
        return dict(answer)

    # a résumé and its versions
    resume = await make_resume(api)
    first = resume["current_version"]["id"]
    one = {"resume_id": resume["id"]}
    await do("list_resumes")
    await do("search_records", q="main")
    await do("get_resume", one)
    await do("analyze_resume", one)
    await do("rename_resume", one, title="Main")
    change = {"place": "/basics/headline/en", "now": "Backend Engineer", "new": "Platform Engineer"}
    await do("edit_resume", one, changes=[change])
    await do(
        "arrange_resume", one, steps=[{"place": "/skills/0", "action": "hide", "words": "Python"}]
    )
    await do("design_resume", one, template="swiss")
    await do("restore_resume_version", one, version_id=first)
    await do("list_resume_versions", one)
    await do("get_resume_version", one, version_id=first)
    await do("check_pages", one, language="en")
    await do("suggest_one_page_fit", one, language="en")
    await do("list_photos")
    await do("translate_text", text="مهندس پرداخت")
    better = await do("improve_line", one, place=LINE)
    await do("list_suggestions", one)
    await do("decide_suggestion", suggestion_id=better["suggestion_id"], decision="rejected")
    made = await do("create_resume", title="Second")
    await do("duplicate_resume", one)
    assert (await api.delete(f"/v1/resumes/{made['id']}")).status_code == 204
    await do("undelete_resume", resume_id=made["id"])

    # a job, the copy made for it, and a letter
    opening: dict[str, Any] = {
        "id": OPENING,
        "title": "Backend engineer",
        "company": "Example Bank",
        "description": JOB,
    }
    opening |= {
        "location_city": "Tehran",
        "description_mode": "full",
        "skills": ["Python"],
        "status": "active",
    }
    monkeypatch.setenv("JARYAN_API_URL", "https://jaryan.internal")
    jaryan = httpx.MockTransport(
        lambda asked: httpx.Response(
            200 if asked.url.path == f"/v1/jobs/{OPENING}" else 404, json=opening
        )
    )
    monkeypatch.setattr(partners, "transport", jaryan)
    await do("get_job_opening", job_id=OPENING)
    tailored = await do("tailor_resume", one, job={"text": JOB})
    copied = {"resume_id": tailored["variant_id"]}
    await do("list_tailorings")
    await do("get_tailoring", tailoring_id=tailored["tailoring_id"])
    await do("get_vitrin_limits")
    changed = copy.deepcopy(CONTENT)
    changed["basics"]["headline"]["en"] = "Senior Backend Engineer"
    now = (await api.get(f"/v1/resumes/{resume['id']}")).json()["version"]
    saved = await api.patch(
        f"/v1/resumes/{resume['id']}", json={"content": changed}, headers={"If-Match": f'"{now}"'}
    )
    assert saved.status_code == 200, saved.text
    found = await do("compare_with_base", copied)
    take = [found["offers"][0]["id"]]
    await do("take_from_base", copied, base_version_id=found["base"]["version_id"], take=take)
    steps = (await do("suggest_next_steps"))["steps"]
    await do("put_away_step", key=steps[0]["key"])
    letter = {
        "letter_id": (await do("create_cover_letter", one, job={"text": JOB}))["cover_letter_id"]
    }
    await do("list_cover_letters")
    await do("get_cover_letter", letter)
    await do("edit_cover_letter", letter, content="Hello team")

    # longer work
    story = "I built payment services at Example Pay from 2021 on."
    work = {"work_id": (await do("start_resume_from_story", story=story, language="en"))["work_id"]}
    await do("list_running_work")
    await do("get_running_work", work)
    await do("cancel_running_work", work)
    await do("restart_running_work", work)

    # files
    title = {"resume_title": "Main"}
    file = {"export_id": (await do("export_resume", one, format="pdf", language="en"))["export_id"]}
    await do("list_exports")
    await do("get_export", file)
    handed = {
        "handoff_id": "hof_1",
        "id": "hof_1",
        "redirect_url": "https://jooya.test/import/hof_1",
    }
    core.replies["/products/jooya/handoffs"] = (201, handed)
    await do("hand_over_export", file | title, product="jooya")
    assert len(core.named("/products/jooya/handoffs")) == 1

    # the public page
    page = await do("set_up_page", one, username="sara-a")
    await do("get_public_page")
    await do("publish_page", page_id=page["id"], visibility="public")
    assert (await api.get("/v1/public/pages/sara-a")).status_code == 200
    await do("get_page_visits")
    badge = {
        "badge_id": "b1",
        "user_id": "usr_sara",
        "achievement_id": "a1",
        "verify_url": "https://tavan.test/b1",
    }
    body = {
        "specversion": "1.0",
        "id": "evt_1",
        "source": "core",
        "type": "tavan.badge.issued",
        "data": badge,
    }
    await consumer.handle(sessions, json.dumps(body).encode())
    [seen] = (await do("list_badges"))["items"]
    named = f"{seen['kind'] or seen['source']} ({seen['date']})"
    await do("show_badges", shown=[seen["id"]], badges=[named])
    assert sql("SELECT shown FROM badges WHERE id = :id", id=seen["id"]).scalar_one() is True
    message = str(uuid.uuid4())
    sql(
        "INSERT INTO page_messages (id, page_id, sender_name, sender_contact, sender_contact_hash, message, spam_score, "
        "status, created_at, updated_at) VALUES (:id, :page, 'Reza', 'reza@example.com', 'x', 'Hello', 0, 'new', now(), "
        "now())",
        id=message,
        page=page["id"],
    )
    await do("list_page_messages")
    await do("mark_page_message", message_id=message, status="read")
    assert sql("SELECT status FROM page_messages WHERE id = :id", id=message).scalar_one() == "read"
    await do("unpublish_page")
    assert (await api.get("/v1/public/pages/sara-a")).status_code == 410

    # links, readers and e-mail
    shared = await do("create_share_link", one, allow_comments=True)
    link = {"link_id": shared["share_link_id"]} | title
    await do("list_share_links")
    await do("update_share_link", link, allow_download=True)
    settings = sql(
        "SELECT allow_download AND allow_comments AND NOT show_contacts FROM share_links WHERE id = :id",
        id=link["link_id"],
    ).scalar_one()
    assert settings is True
    comments = [str(uuid.uuid4()), str(uuid.uuid4())]
    for id_ in comments:
        sql(
            "INSERT INTO share_comments (id, owner_id, link_id, resume_id, path, quote, author, text, proposal, status, "
            "created_at, updated_at) VALUES (:id, 'usr_sara', :link, :resume, :path, 'Answered support tickets', 'Reza', "
            "'', 'Led the support team', 'open', now(), now())",
            id=id_,
            link=link["link_id"],
            resume=resume["id"],
            path=LINE,
        )
    await do("list_share_comments", one)
    texts = {"now": "Answered support tickets", "new": "Led the support team"}
    await do("use_share_comment", texts, comment_id=comments[0])
    await do("close_share_comment", comment_id=comments[1])
    assert dict(sql("SELECT id::text, status FROM share_comments").all()) == {
        comments[0]: "accepted",
        comments[1]: "closed",
    }
    await do("revoke_share_link", link)
    revoked = sql(
        "SELECT revoked_at IS NOT NULL FROM share_links WHERE id = :id", id=link["link_id"]
    ).scalar_one()
    assert revoked is True
    mail = {"message": "Here is my résumé.", "language": "en"}
    await do("preview_resume_email", mail)
    current = (await api.get(f"/v1/resumes/{resume['id']}")).json()["current_version"]["id"]
    await do(
        "send_resume",
        one | title | mail,
        version_id=current,
        to="hr@example.com",
        subject="Backend role",
    )
    await do("list_sent_resumes")
    assert sql("SELECT subject, recipient FROM sendings").one() == (
        "Backend role",
        "hr@example.com",
    )
    ticket = await do("ask_support", category="page", subject="Address", message="Can I change it?")
    await do("list_support_requests")
    assert sql("SELECT id::text, owner_id, message FROM support_tickets").one() == (
        ticket["ticket_id"],
        "usr_sara",
        "Can I change it?",
    )

    # Exact reads and one approved change at a time, on the person's existing routes.
    created = await do("add_career_fact", type="skill", payload={"name": "Aster"})
    assert created["status"] == "confirmed"
    sql("UPDATE facts SET status = 'pending', confirmed_at = NULL WHERE id = :i", i=created["id"])

    async def snapshot() -> dict[str, str]:
        row = next(
            row
            for row in (await do("list_career_facts"))["items"]
            if row["fact_id"] == created["id"]
        )
        return {k: row[k] for k in ("fact_id", "expected_text", "version")}

    await do("edit_career_fact", await snapshot(), payload={"name": "Aster Studio"})
    confirmed = await do("confirm_career_fact", await snapshot())
    assert confirmed["status"] == "confirmed"
    facts = (await api.get("/v1/facts")).json()
    verified = next(row for row in facts if row["id"] == created["id"])
    assert verified["status"] == "confirmed"
    assert verified["payload"] == {"name": "Aster Studio"}
    term = await do("add_glossary_term", fa="شغل", en="Job")
    assert term["id"] in [item["id"] for item in (await do("list_glossary"))["items"]]
    sql("""INSERT INTO milestones (id,owner_id,roadmap_id,milestone_id,skill_ids,finished_at,settled)
        VALUES (gen_random_uuid(),'usr_sara',gen_random_uuid(),gen_random_uuid(),'[]',now(),false)""")
    assert len((await do("list_milestones"))["items"]) == 1
    imported = await do("import_resume_text", text="I used Aster Studio for page layout.")
    assert imported["id"] in [it["id"] for it in (await do("list_imports"))["items"]]
    assert (await do("get_import", import_id=imported["id"]))["kind"] == "text"
    assert (await do("get_import_status", task_id=imported["task_id"]))["id"] == imported["id"]

    # no list ends in silence: each says how many there are, and its last row can be reached
    fresh = "gen_random_uuid()"
    long: list[tuple[str, dict[str, Any], str, dict[str, Any], str]] = [
        ("list_career_facts", {}, "facts", {}, ""),
        ("list_glossary", {}, "glossary_terms", {}, ""),
        ("list_imports", {}, "import_tasks", {}, ""),
        ("list_milestones", {}, "milestones", {}, f", 'milestone_id', {fresh}"),
        ("list_resume_versions", one, "resume_versions", {}, ", 'version_no', 1000 + n"),
        ("list_photos", {}, "photos", {}, ""),
        ("list_suggestions", one, "suggestions", {"status": "pending"}, ""),
        ("list_tailorings", {}, "tailorings", {}, ""),
        ("list_cover_letters", {}, "cover_letters", {}, ""),
        ("list_running_work", {}, "ai_jobs", {}, ""),
        ("list_exports", {}, "exports", {}, ""),
        ("list_page_messages", {}, "page_messages", {}, ""),
        ("list_badges", {}, "badges", {}, f", 'ref', {fresh}"),
        ("list_share_links", {}, "share_links", {"slug": None}, f", 'token_hash', {fresh}"),
        ("list_share_comments", one, "share_comments", {"status": "open"}, ""),
        ("list_sent_resumes", {}, "sendings", {}, ""),
        ("list_support_requests", {}, "support_tickets", {}, ""),
    ]
    assert {name for name, *_ in long} | {"list_resumes"} == {
        name for name in TOOLS if name.startswith("list_")
    }
    for name, given, table, over, unique in long:
        if name == "list_photos":  # at most ten are kept
            continue
        which = f"resume_id = '{resume['id']}'" if given else "true"
        copy_it = COPY.format(table=table, unique=unique, which=which)
        sql(copy_it, over=json.dumps(over), copies=COPIES)
        listed = await do(name, given)
        total = listed["total"]
        assert total >= COPIES, name
        assert listed["shown"] == f"20 of {total}", name
        assert "call again with skip=20" in listed["more"], name
        last = await do(name, given, skip=total - 1)
        assert (len(last["items"]), last["shown"], "more" in last) == (1, f"1 of {total}", False), (
            name
        )
    sql(COPY.format(table="resumes", unique="", which="deleted_at IS NULL"), over="{}", copies=25)
    listed = await do("list_resumes")
    assert (len(listed["items"]), "cursor" in listed["more"]) == (20, True)
    assert (await do("list_resumes", cursor=listed["next_cursor"]))["items"]
    checked = await do("analyze_resume", one)
    assert len(checked["top_findings"]) == min(5, checked["findings_total"])
    every = await do("analyze_resume", one, all_findings=True)
    assert len(every["top_findings"]) == every["findings_total"]
    some, whole = await do("suggest_next_steps"), await do("suggest_next_steps", more=True)
    assert len(some["steps"]) <= 4
    assert len(whole["steps"]) == some["total"]

    await do(
        "open_vitrin_page", page="delete_resume", id=resume["id"]
    )  # gives the page and does nothing
    assert (await api.get(f"/v1/resumes/{resume['id']}")).status_code == 200
    assert called == set(TOOLS)
    assert called - set(scopes) == {"open_vitrin_page"}
    assert reviewed == {name for name, kind in TOOLS.items() if kind in {"outward", "critical"}}
    assert replayed == {name for name, kind in TOOLS.items() if kind != "read"}
    assert set(ALSO_REQUIRED) <= replayed
