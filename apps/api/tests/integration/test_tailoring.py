"""Tailoring and the AI routes. A tailored résumé contains only what the person provided."""

import asyncio
import json

import pytest
from api_doubles import CONTENT, JOB, FakeCore, agent_auth, auth, make_resume
from httpx import AsyncClient
from model_double import ScriptedModel
from vitrin_ai.llm import AIUnavailable
from vitrin_ai.pipeline.tailor import text_of
from vitrin_api import ai_model

pytestmark = pytest.mark.integration


async def test_confirm_only_selected_skills_once_without_changing_the_copy(api: AsyncClient) -> None:
    master = await make_resume(api)
    body = {"master_id": master["id"], "job_text": "A backend team seeks Django and FastAPI, with 3 years experience."}
    match = (await api.post("/v1/ai/tailor", json=body)).json()
    assert {"Django", "FastAPI"} <= set(match["coverage"]["maybe"])
    path = f"/v1/tailorings/{match['tailoring_id']}"
    confirm = path + "/confirm-skills"
    variant = f"/v1/resumes/{match['variant_id']}"
    original = (await api.get(variant)).json()
    chosen = {"skills": ["Django"]}
    for headers, expected in (
        (auth("usr_reza"), 404),
        (auth(scope="vitrin.facts:write vitrin.facts:read"), 403),
        (auth(scope="vitrin.facts:write vitrin.resumes:read"), 403),
        (auth(scope="vitrin.facts:read vitrin.resumes:read"), 403),
        (agent_auth(), 403),
        (auth(token_type="service"), 403),
    ):
        assert (await api.post(confirm, json=chosen, headers=headers)).status_code == expected
    facts = "/v1/facts?type_filter=skill"
    for extra in ("Unexpected", "3 years experience", "Django"):
        assert (await api.post(confirm, json={"skills": ["Django", extra]})).status_code == 422
    assert (await api.post(confirm, json={"skills": []})).status_code == 422
    assert (await api.get(facts)).json() == []
    results = await asyncio.gather(*(api.post(confirm, json=chosen) for _ in range(2)))
    assert sorted(r.json()["added"] for r in results) == [0, 1]
    assert (await api.post(confirm, json=chosen)).json()["added"] == 0
    [fact] = (await api.get(facts)).json()
    assert fact["payload"] == {"name": "Django"}
    assert fact["provenance"] == "user_answer"
    assert fact["status"] == "confirmed"
    for item in ((await api.get(path)).json(), (await api.get("/v1/tailorings")).json()[0]):
        assert item["needs_confirmation"] == ["FastAPI"]
        assert "Django" in item["coverage"]["have"]
        assert "Django" not in item["coverage"]["maybe"]
        assert any(name.startswith("3 years") for name in item["coverage"]["maybe"])
    scoped = (await api.get(path, headers=auth(scope="vitrin.resumes:read"))).json()
    assert "Django" not in scoped["coverage"]["have"]
    assert (await api.get(variant)).json()["current_version"]["id"] == original["current_version"]["id"]
    assert (await api.delete(f"/v1/facts/{fact['id']}")).status_code == 204
    assert "Django" in (await api.get(path)).json()["needs_confirmation"]
    assert (await api.delete(variant)).status_code == 204
    assert (await api.post(confirm, json=chosen)).status_code == 404
    assert (await api.get(facts)).json() == []


async def test_the_conservative_variant_only_moves_the_persons_words(api: AsyncClient, model: ScriptedModel) -> None:
    master = await make_resume(api)
    body = {"master_id": master["id"], "job_text": JOB, "job_title": "Backend Engineer"}
    answer = await api.post("/v1/ai/tailor", json=body)
    assert answer.status_code == 201, answer.text
    done = answer.json()
    assert model.asked == []  # no model is needed to reorder
    assert {"Python", "PostgreSQL"} <= set(done["coverage"]["have"])
    assert done["coverage"]["missing"] == ["Kubernetes"]
    assert [c["change"] for c in done["changes"]] == ["reordered"]

    variant = (await api.get(f"/v1/resumes/{done['variant_id']}")).json()
    assert (variant["kind"], variant["parent_id"]) == ("variant", master["id"])
    content = variant["current_version"]["content"]
    assert content["experience"][0]["highlights"][0]["text"]["en"].startswith("Built payment")
    assert sorted(text_of(content).split()) == sorted(text_of(CONTENT).split())
    assert "Kubernetes" not in json.dumps(content)
    assert (await api.get(f"/v1/tailorings/{done['tailoring_id']}")).json()["variant_id"] == done["variant_id"]
    stranger = await api.get(f"/v1/tailorings/{done['tailoring_id']}", headers=auth("usr_reza"))
    assert stranger.status_code == 404
    assert [row["tailoring_id"] for row in (await api.get("/v1/tailorings")).json()] == [done["tailoring_id"]]
    assert (await api.delete(f"/v1/resumes/{done['variant_id']}")).status_code == 204
    assert (await api.get("/v1/tailorings")).json() == []


async def test_same_wording_does_not_leave_a_hidden_suggestion(api: AsyncClient, model: ScriptedModel) -> None:
    resume = await make_resume(api)
    before = "Answered support tickets"
    model.answers["rewrite"] = {"rewritten_text": before}
    response = await api.post(
        "/v1/ai/rewrite",
        json={"resume_id": resume["id"], "bullet_text": before, "path": "/experience/0/highlights/0/text/en"},
    )
    assert response.status_code == 200
    assert response.json()["rewritten_text"] == before
    assert response.json()["suggestion_id"] is None
    pending = await api.get("/v1/suggestions", params={"resume_id": resume["id"]})
    assert pending.status_code == 200
    assert not pending.json()


async def test_applying_a_reviewed_sentence_and_its_decision_is_atomic(api: AsyncClient, model: ScriptedModel) -> None:
    resume = await make_resume(api)
    rid = resume["id"]
    before = "Answered support tickets"
    after = "Resolved support tickets"
    pointer = "/experience/0/highlights/0/text/en"
    model.answers["rewrite"] = {"rewritten_text": after}
    payload = {"resume_id": rid, "bullet_text": before, "path": pointer}
    suggestions = [(await api.post("/v1/ai/rewrite", json=payload)).json() for _ in range(3)]
    url, rejected, stale = [f"/v1/suggestions/{s['suggestion_id']}/apply" for s in suggestions]
    body = {"resume_id": rid, "version": 1, "after": after}
    assert (await api.post(url, json=body, headers=agent_auth())).status_code == 403
    assert (await api.post(url, json=body, headers=auth("usr_reza"))).status_code == 404
    other_id = (await make_resume(api))["id"]
    for modify, error in (({"resume_id": other_id}, 404), ({"version": 2}, 412), ({"after": " "}, 422)):
        assert (await api.post(url, json={**body, **modify})).status_code == error
    assert (await api.post(rejected.replace("/apply", "/decision"), json={"decision": "rejected"})).status_code == 200
    assert (await api.post(rejected, json=body)).status_code == 409
    assert (await api.get(f"/v1/resumes/{rid}")).json()["version"] == 1
    results = await asyncio.gather(api.post(url, json=body), api.post(url, json=body))
    assert sorted(r.status_code for r in results) == [200, 409]
    ok = next(r for r in results if r.status_code == 200).json()
    assert ok["status"] == "accepted"
    assert ok["version"] == 2
    assert (await api.post(url.replace("/apply", "/decision"), json={"decision": "rejected"})).status_code == 409
    assert (await api.post(stale, json=body)).status_code == 412
    assert (await api.post(stale, json={**body, "version": 2})).status_code == 422
    current = (await api.get(f"/v1/resumes/{rid}")).json()
    assert current["version"] == 2
    assert current["current_version"]["content"]["experience"][0]["highlights"][0]["text"]["en"] == after
    [pending] = (await api.get(f"/v1/suggestions?resume_id={rid}")).json()
    assert pending["id"] == suggestions[-1]["suggestion_id"]


async def test_removed_evidence_never_enters_a_resume_on_apply(api: AsyncClient, model: ScriptedModel) -> None:
    rid = (await make_resume(api))["id"]
    fact = (await api.post("/v1/facts", json={"type": "skill", "payload": {"name": "Kubernetes"}})).json()
    after = "Answered Kubernetes support tickets"
    model.answers["rewrite"] = {"rewritten_text": after}
    request = {"resume_id": rid, "bullet_text": "Answered support tickets", "path": "/experience/0/highlights/0/text/en"}
    reply = (await api.post("/v1/ai/rewrite", json=request)).json()
    assert (await api.delete(f"/v1/facts/{fact['id']}")).status_code == 204
    path = f"/v1/suggestions/{reply['suggestion_id']}/apply"
    change = {"resume_id": rid, "version": 1, "after": after}
    result = await api.post(path, json=change)
    assert result.status_code == 422
    assert result.json()["code"] == "FACT_LOCK_FAILED"
    item = (await api.get(f"/v1/resumes/{rid}")).json()
    assert item["version"] == 1
    assert "Kubernetes" not in str(item["current_version"])


async def test_an_invented_sentence_never_reaches_the_variant(api: AsyncClient, model: ScriptedModel) -> None:
    master = await make_resume(api)
    model.answers["requirements"] = {"requirements": []}
    model.answers["rewrite"] = {"rewritten_text": "Built payment services with Python, PostgreSQL and Kubernetes"}
    body = {"master_id": master["id"], "job_text": JOB, "mode": "balanced"}
    done = (await api.post("/v1/ai/tailor", json=body)).json()
    assert done["blocked_paths"] == ["/experience/0/highlights/0"]
    content = (await api.get(f"/v1/resumes/{done['variant_id']}")).json()["current_version"]["content"]
    assert content["experience"][0]["highlights"][0]["text"]["en"] == "Built payment services with Python and PostgreSQL"

    model.answers["rewrite"] = {"rewritten_text": "Built payment services in Python on PostgreSQL"}
    done = (await api.post("/v1/ai/tailor", json=body)).json()
    assert done["blocked_paths"] == []
    change = done["changes"][-1]
    assert (change["change"], change["path"]) == ("suggested", "/experience/0/highlights/0/text/en")

    # the variant keeps the person's words until they accept the suggestion themselves
    variant = (await api.get(f"/v1/resumes/{done['variant_id']}")).json()
    text = variant["current_version"]["content"]["experience"][0]["highlights"][0]["text"]
    assert text["en"] == change["before"] == "Built payment services with Python and PostgreSQL"
    path = f"/v1/suggestions?resume_id={done['variant_id']}"
    waiting = (await api.get(path)).json()
    assert [(w["id"], w["after"]) for w in waiting] == [(change["suggestion_id"], change["after"])]
    assert (await api.get(path, headers=auth("usr_reza"))).json() == []
    accept = [{"op": "test", "path": change["path"], "value": change["before"]},
              {"op": "replace", "path": change["path"], "value": change["after"]}]
    saved = await api.patch(
        f"/v1/resumes/{done['variant_id']}", json=accept, headers={"If-Match": f'"{variant["version"]}"'}
    )
    assert saved.status_code == 200, saved.text
    decision = await api.post(f"/v1/suggestions/{waiting[0]['id']}/decision", json={"decision": "accepted"})
    assert decision.json()["status"] == "accepted"
    assert (await api.get(path)).json() == []


async def test_the_monthly_limit_counts_only_what_was_made(
    api: AsyncClient, model: ScriptedModel, core: FakeCore
) -> None:
    master = await make_resume(api)
    body = {"master_id": master["id"], "job_text": JOB}
    failed = await api.post("/v1/ai/tailor", json={**body, "mode": "balanced"})
    assert (failed.status_code, failed.json()["type"].rsplit("/", 1)[-1]) == (503, "ai-unavailable")
    for _ in range(5):
        assert (await api.post("/v1/ai/tailor", json=body)).status_code == 201
    refused = await api.post("/v1/ai/tailor", json=body)
    assert (refused.status_code, refused.json()["limit"]) == (403, 5)
    assert (await api.get("/v1/me/entitlements")).json()["usage"] == {"tailorings_per_month": 5}
    assert core.named("/usage") == []  # the free plan belongs to a person, not to a workspace


async def test_a_workspace_plan_needs_membership(api: AsyncClient, core: FakeCore) -> None:
    core.replies["/users/usr_sara"] = (200, {"id": "usr_sara", "orgs": [{"id": "org_1", "name": "A", "role": "member"}]})
    core.replies["/entitlements"] = (
        200,
        {"plan": "team", "plan_id": "vitrin-team", "status": "active", "limits": {"tailorings_per_month": 50}},
    )
    mine = (await api.get("/v1/me/entitlements", headers={"X-Resana-Org": "org_1"})).json()
    other = (await api.get("/v1/me/entitlements", headers={"X-Resana-Org": "org_2"})).json()
    assert (mine["plan"], mine["org_id"], mine["limits"]["tailorings_per_month"]) == ("vitrin-team", "org_1", 50)
    assert (other["plan"], other["org_id"]) == ("vitrin-free", None)

    master = await make_resume(api)
    body = {"master_id": master["id"], "job_text": JOB}
    assert (await api.post("/v1/ai/tailor", json=body, headers={"X-Resana-Org": "org_1"})).status_code == 201
    assert core.named("/usage") == [{"org_id": "org_1", "unit": "tailorings_per_month", "quantity": 1}]


async def test_two_requests_cannot_share_the_last_one(api: AsyncClient) -> None:
    master = await make_resume(api)
    body = {"master_id": master["id"], "job_text": JOB}
    for _ in range(4):
        assert (await api.post("/v1/ai/tailor", json=body)).status_code == 201
    answers = await asyncio.gather(*(api.post("/v1/ai/tailor", json=body) for _ in range(3)))
    assert sorted(a.status_code for a in answers) == [201, 403, 403]


async def test_job_links_are_not_opened(api: AsyncClient) -> None:
    master = await make_resume(api)
    body = {"resume_id": master["id"], "job": {"url": "https://jobs.example.com/1"}}
    answer = await api.post("/v1/cover-letters", json=body)
    assert answer.status_code == 422
    assert "job-fetch-blocked" in answer.json()["type"]


async def test_a_cover_letter_from_facts(api: AsyncClient, model: ScriptedModel) -> None:
    master = await make_resume(api)
    model.answers["requirements"] = {"requirements": []}
    model.answers["cover_letter"] = {"content": "Dear team, I built payment services with Python and PostgreSQL."}
    body = {"resume_id": master["id"], "job": {"text": JOB, "company": "Example Bank"}}
    letter = await api.post("/v1/cover-letters", json=body)
    assert letter.status_code == 201, letter.text
    assert letter.json()["content"].endswith("Sara Ahmadi")
    assert (await api.get(f"/v1/cover-letters/{letter.json()['id']}")).json() == letter.json()
    assert "sara@example.com" not in json.dumps(model.asked)
    listed = (await api.get("/v1/cover-letters")).json()
    assert [(row["id"], row["company"]) for row in listed] == [(letter.json()["id"], "Example Bank")]

    model.answers["cover_letter"] = {"content": "I led 12 engineers at Google."}
    refused = await api.post("/v1/cover-letters", json=body)
    assert refused.status_code == 422
    assert {"12", "Google"} <= set(refused.json()["unsupported"])
    path = f"/v1/cover-letters/{letter.json()['id']}"
    assert (await api.delete(path, headers=auth("usr_reza"))).status_code == 404
    assert (await api.delete(path)).status_code == 204
    assert (await api.get("/v1/cover-letters")).json() == []


async def test_cover_letter_evidence_is_private_and_cleared_on_edit(api: AsyncClient, model: ScriptedModel) -> None:
    master = await make_resume(api)
    row = await api.post("/v1/facts", json={"type": "skill", "payload": {"name": "Kubernetes"}})
    fact_id = row.json()["id"]
    assert (await api.post(f"/v1/facts/{fact_id}/confirm")).status_code == 200
    model.answers["requirements"] = {"requirements": []}
    model.answers["cover_letter"] = {"content": "Dear team, I built services with Kubernetes."}
    body = {"resume_id": master["id"], "job": {"text": JOB, "company": "Example Bank"}}
    created = await api.post("/v1/cover-letters", json=body)
    assert created.status_code == 201
    path = f"/v1/cover-letters/{created.json()['id']}"
    assert created.json()["evidence"] == [{"id": fact_id, "label": "Kubernetes", "position": 0}]
    assert (await api.get(path)).json() == created.json()
    assert (await api.get(path, headers=auth(scope="vitrin.letters:write"))).json()["evidence"] == []
    assert (await api.get(path, headers=auth("usr_other"))).status_code == 404
    changed = await api.put(path, json={"content": "I built services using Python."})
    assert changed.json()["evidence"] == []
    assert (await api.get(path)).json()["fact_refs"] == []


async def test_rewrite_translate_and_decide(api: AsyncClient, model: ScriptedModel) -> None:
    resume = await make_resume(api)
    asked = await api.post("/v1/ai/rewrite", json={"bullet_text": "Worked on services and improved performance."})
    assert asked.json()["needs_user_clarification"] is True
    assert asked.json()["clarification_question"]
    assert model.asked == []

    bullet = {"bullet_text": "Worked on developing FastAPI endpoints.", "resume_id": resume["id"]}
    assert (await api.post("/v1/ai/rewrite", json=bullet)).status_code == 503
    model.answers["rewrite"] = {"rewritten_text": "Developed FastAPI endpoints."}
    done = (await api.post("/v1/ai/rewrite", json=bullet)).json()
    assert done["rewritten_text"] == "Developed FastAPI endpoints."
    path = f"/v1/suggestions/{done['suggestion_id']}/decision"
    assert (await api.post(path, json={"decision": "accepted"})).json()["status"] == "accepted"
    assert (await api.post(path, json={"decision": "accepted"}, headers=auth("usr_reza"))).status_code == 404

    model.answers["translate"] = {"translated_text": "Sharif University of Technology"}
    text = {"text": "دانشگاه صنعتی شریف", "source_lang": "fa", "target_lang": "en"}
    assert (await api.post("/v1/ai/translate", json=text)).json()["translated_text"] == "Sharif University of Technology"


async def test_a_draft_is_not_saved(api: AsyncClient, model: ScriptedModel) -> None:
    assert (await api.post("/v1/ai/resume-build", json={"user_story": ""})).status_code == 422
    story = {"user_story": "I am Sara Ahmadi and I work with Python every day", "language": "en"}
    model.answers["structure"] = {"full_name": "Sara Ahmadi", "skills": ["Python", "Go"]}
    draft = (await api.post("/v1/ai/resume-build", json=story)).json()
    assert draft["content"]["skills"] == [{"name": {"en": "Python"}}]
    assert draft["removed"] == ["Go"]
    assert (await api.get("/v1/resumes")).json() == []


async def test_analysis_is_kept(api: AsyncClient, sql) -> None:
    resume = await make_resume(api)
    analysis = await api.post("/v1/ai/analyze", json={"resume_id": resume["id"]}, headers=agent_auth())
    assert analysis.status_code == 201
    assert 0 < analysis.json()["score"] <= 100
    assert sql("SELECT count(*) FROM analyses WHERE owner_id = 'usr_sara'").scalar() == 1


async def test_the_model_is_cores_and_personal_details_are_masked(core: FakeCore) -> None:
    core.replies["/ai/openai/v1/chat/completions"] = (200, {"choices": [{"message": {"content": "{}"}}]})
    messages = [{"role": "user", "content": "write to sara@example.com or 09121234567"}]
    assert await ai_model.CoreChat().complete(messages, task="requirements") == "{}"
    sent = core.named("/ai/")[0]
    assert sent["model"] == "fast"
    assert "sara@example.com" not in json.dumps(sent)
    assert "09121234567" not in json.dumps(sent)
    core.replies["/ai/openai/v1/chat/completions"] = (200, {"choices": []})
    with pytest.raises(AIUnavailable):
        await ai_model.CoreChat().complete(messages, task="rewrite")


@pytest.mark.parametrize(
    ("task", "data", "brief"),
    [
        ("structure", {"text": "I write documentation for internal tools."}, True),
        ("structure", {"text": "a" * 361}, False),
        ("structure", {"text": "First role\nSecond role"}, False),
        ("translate", {"text": "نوشتن مستندات فنی"}, True),
        ("translate", {"text": "Title", "glossary": {"term": "a" * 1600}}, False),
        ("rewrite", {"bullet": "Wrote reports", "facts": []}, True),
        ("rewrite", {"bullet": "Wrote reports", "facts": [{}, {}]}, False),
        ("cover_letter", {"words": 150, "facts": [{}], "matched": []}, True),
        ("cover_letter", {"words": 300, "facts": [{}], "matched": []}, False),
        ("cover_letter", {"words": 150, "facts": [{}], "matched": ["A", "B"]}, False),
        ("fact_check", {"sources": ["One claim", "Position . Organization"], "text": "Claim"}, True),
        ("fact_check", {"sources": ["One", "Two", "Three"], "text": "Claim"}, False),
        ("unknown", {"text": "Other work"}, False),
    ],
)
async def test_compact_structured_answers_keep_fact_checks_and_masking(
    core: FakeCore, task: str, data: dict[str, object], brief: bool,
) -> None:
    core.replies["/ai/openai/v1/chat/completions"] = (200, {"choices": [{"message": {"content": "{}"}}]})
    messages = [
        {"role": "system", "content": "Private contact sara@example.com"},
        {"role": "user", "content": json.dumps(data)},
    ]
    assert await ai_model.CoreChat().complete(messages, task=task) == "{}"
    sent = core.named("/ai/")[0]
    assert sent["model"] == ("fast" if brief else "smart")
    assert sent["max_tokens"] == (2200 if brief else 4000)
    assert ("temperature" in sent) is not brief
    assert "sara@example.com" not in json.dumps(sent)
    assert sent["response_format"] == {"type": "json_object"}


async def test_changed_sources_prevent_sharing_unchanged_generated_claims(
    api: AsyncClient, model: ScriptedModel,
) -> None:
    rid = (await make_resume(api))["id"]
    for label in ("Redis", "Kubernetes"):
        row = (await api.post("/v1/facts", json={"type":"skill","payload":{"name":label}})).json()
        fid = row["id"]
        assert (await api.post(f"/v1/facts/{fid}/confirm")).status_code == 200
    text = "Built payment services with Kubernetes"
    model.answers["rewrite"] = {"rewritten_text":text}
    pointer = "/experience/0/highlights/0/text/en"
    request = {"resume_id":rid,"bullet_text":"Built payment services", "path":pointer}
    limited = auth(scope="vitrin.resumes:write")
    assert (await api.post("/v1/ai/rewrite", json=request, headers=limited)).status_code == 422
    reply = (await api.post("/v1/ai/rewrite", json=request)).json()
    assert reply["evidence"] == [{"id":fid,"label":"Kubernetes","position":1}]
    pending = f"/v1/suggestions?resume_id={rid}"
    assert (await api.get(pending)).json()[0]["evidence"] == reply["evidence"]
    assert (await api.get(pending,headers=agent_auth())).json()[0]["evidence"] == []
    assert (await api.get(pending,headers=auth("usr_other"))).json() == []
    decision = f"/v1/suggestions/{reply['suggestion_id']}/decision"
    assert (await api.post(decision,json={"decision":"accepted"})).status_code == 200
    patch = [{"op":"replace","path":pointer,"value":text}]
    saved = await api.patch(f"/v1/resumes/{rid}",json=patch,headers={"If-Match":'"1"'})
    assert saved.status_code == 200
    exported = (await api.post("/v1/exports",json={"resume_id":rid,"format":"docx","language":"en"})).json()
    assert exported["status"] == "completed"
    assert (await api.put("/v1/pages",json={"username":"ledger-owner","resume_id":rid})).status_code == 200
    duplicate = (await api.post(f"/v1/resumes/{rid}/duplicate", json={"title":"Other role"})).json()["id"]
    variant = (await api.post("/v1/ai/tailor", json={"master_id":rid, "job_text":JOB})).json()["variant_id"]
    for copy_id in (duplicate, variant):
        assert (await api.get(f"/v1/suggestions?resume_id={copy_id}")).json() == []
    assert (await api.post(f"/v1/facts/{fid}/reject")).status_code == 200
    for url, payload in (
        (decision,{"decision":"accepted"}),
        ("/v1/pages/publish",{}),
        ("/v1/exports",{"resume_id":rid,"format":"docx","language":"en"}),
        (f"/v1/exports/{exported['id']}/handoff",{"product":"jooya"}),
        ("/v1/share-links",{"resume_id":rid,"purpose":"Candidate"}),
        ("/v1/share-links",{"resume_id":duplicate,"purpose":"Candidate"}),
        ("/v1/share-links",{"resume_id":variant,"purpose":"Candidate"}),
    ):
        rejected = await api.post(url,json=payload)
        assert rejected.status_code == 422, (url,rejected.text)
        assert "Kubernetes" in rejected.json()["unsupported"]
    patch[0]["value"] = "Built payment services"
    assert (await api.patch(f"/v1/resumes/{rid}",json=patch,headers={"If-Match":'"2"'})).status_code == 200
    assert (await api.post("/v1/pages/publish",json={})).status_code == 200
