import uuid
from typing import Any

import pytest
from api_doubles import CONTENT, auth, make_resume
from httpx import AsyncClient

pytestmark = pytest.mark.integration


async def test_autosave_history_and_conflicts(api: AsyncClient) -> None:
    empty = (await api.post("/v1/resumes", json={"title": "Test Developer CV"})).json()
    assert empty["version"] == empty["current_version"]["version_no"] == 1
    assert empty["current_version"]["content"]["schema_version"] == "resume.v1"

    resume = await make_resume(api)
    path = f"/v1/resumes/{resume['id']}"
    patch = [{"op": "replace", "path": "/basics/headline/en", "value": "Platform Engineer"}]
    assert (await api.patch(path, json=patch)).status_code == 412
    saved = await api.patch(path, json=patch, headers={"If-Match": '"1"'})
    assert saved.status_code == 200, saved.text
    assert saved.headers["etag"] == '"2"'
    late = await api.patch(path, json=patch, headers={"If-Match": '"1"'})
    assert (late.status_code, late.json()["current_revision"]) == (412, 2)
    bad = [{"op": "add", "path": "/experience", "value": "x"}]
    assert (await api.patch(path, json=bad, headers={"If-Match": '"2"'})).status_code == 422

    versions = (await api.get(f"{path}/versions")).json()
    assert [v["version_no"] for v in versions] == [2, 1]
    first = (await api.get(f"{path}/versions/{versions[1]['id']}")).json()
    assert first["content"] == CONTENT
    # a version of one résumé is not found under another
    assert (await api.get(f"/v1/resumes/{empty['id']}/versions/{versions[1]['id']}")).status_code == 404


async def test_trash_and_copy(api: AsyncClient) -> None:
    resume = await make_resume(api)
    path = f"/v1/resumes/{resume['id']}"
    copy = (await api.post(f"{path}/duplicate", json={"title": "Copy"})).json()
    assert copy["title"] == "Copy"
    assert copy["current_version"]["content"] == CONTENT
    assert (await api.delete(path)).status_code == 204
    assert (await api.get(path)).status_code == 404
    assert [r["title"] for r in (await api.get("/v1/resumes")).json()] == ["Copy"]
    assert (await api.post(f"{path}/undelete")).status_code == 200
    assert (await api.get(path)).status_code == 200


async def test_facts_are_confirmed_by_the_person(api: AsyncClient, sql) -> None:
    fact = (await api.post("/v1/facts", json={"type": "skill", "payload": {"name": "Python"}})).json()
    assert (fact["status"], fact["provenance"]) == ("confirmed", "manual")
    # nobody can claim that something was read from a file
    forged = {"type": "skill", "payload": {"name": "Go"}, "provenance": "cv_import"}
    assert (await api.post("/v1/facts", json=forged)).status_code == 422

    sql("UPDATE facts SET status = 'pending', confirmed_at = NULL")
    assert (await api.get("/v1/facts", params={"status_filter": "confirmed"})).json() == []
    confirmed = (await api.post(f"/v1/facts/{fact['id']}/confirm")).json()
    assert confirmed["status"] == "confirmed"
    assert confirmed["confirmed_at"]
    assert (await api.post("/v1/facts/bulk-confirm", json={"fact_ids": [str(uuid.uuid4())]})).status_code == 404
    assert (await api.post(f"/v1/facts/{fact['id']}/reject")).json()["status"] == "rejected"
    changed = await api.patch(f"/v1/facts/{fact['id']}", json={"payload": {"name": "Rust"}})
    assert changed.json()["payload"] == {"name": "Rust"}
    assert (await api.delete(f"/v1/facts/{fact['id']}")).status_code == 204
    assert (await api.get("/v1/facts")).json() == []


async def test_glossary_is_the_persons_own(api: AsyncClient, sql) -> None:
    term = (await api.post("/v1/glossary", json={"fa": "رسانا", "en": "Resana"})).json()
    assert [t["en"] for t in (await api.get("/v1/glossary")).json()] == ["Resana"]
    assert (await api.delete(f"/v1/glossary/{term['id']}")).status_code == 204
    assert (await api.delete(f"/v1/glossary/{term['id']}")).status_code == 404


async def test_the_titles_for_a_list_are_asked_for_by_id(api: AsyncClient) -> None:
    made = [(await api.post("/v1/resumes", json={"title": f"Title {n}"})).json()["id"] for n in range(3)]
    asked = [made[2], made[0], str(uuid.uuid4())]
    found = await api.get("/v1/resumes", params={"ids": asked})
    assert {row["id"] for row in found.json()} == {made[0], made[2]}
    assert found.headers["x-total-count"] == "2"
    assert (await api.get("/v1/resumes", params={"ids": asked}, headers=auth("usr_other"))).json() == []
    assert (await api.get("/v1/resumes", params={"ids": "no-id"})).status_code == 422


async def test_a_list_is_searched_whole_and_not_only_its_first_page(api: AsyncClient, sql: Any) -> None:
    oldest = (await api.post("/v1/resumes", json={"title": "رزومه\u200cی آموزش ۱۲۳ Backend_100%"})).json()
    sql(
        """
        INSERT INTO resumes (id, owner_id, kind, title, search_text, languages, template_id, version, created_at,
                             updated_at)
        SELECT gen_random_uuid(), r.owner_id, 'master', 'Copy ' || n, 'copy ' || n, ARRAY['en'], r.template_id, 1,
               now() + n * interval '1 second', now() + n * interval '1 second'
        FROM resumes r, generate_series(1, 1000) n
        """
    )

    async def find(**params: Any) -> tuple[list[dict[str, Any]], int]:
        found = await api.get("/v1/resumes", params=params)
        assert found.status_code == 200, found.text
        return found.json(), int(found.headers["x-total-count"])

    rows, total = await find(limit=50)
    assert (len(rows), total) == (50, 1001)
    assert oldest["id"] not in [r["id"] for r in rows]
    for typed in ("رزومه ی", "رزومهی", "اموزش", "آموزش 123", "١٢٣ رزومه", "backend", "ACKEND_1", "100%"):
        rows, total = await find(q=typed)
        assert ([r["id"] for r in rows], total) == ([oldest["id"]], 1), typed
    assert (await find(q="زبان"))[1] == 0
    assert (await find(q="_"))[1] == 1  # a sign is a sign, not a pattern
    assert (await find(q="copy", language="fa"))[1] == 0
    assert (await find(q="copy 13", language="en", kind="master"))[1] == 20
    rows, _ = await find(sort="title", q="copy", limit=2)
    assert [r["title"] for r in rows] == ["Copy 1", "Copy 10"]
    last, _ = await find(limit=50, offset=1000)
    assert [r["id"] for r in last] == [oldest["id"]]
    await api.put(f"/v1/resumes/{oldest['id']}/title", json={"title": "تازه"})
    assert (await find(q="backend"))[1] == 0
    assert (await find(q="تازه"))[1] == 1
