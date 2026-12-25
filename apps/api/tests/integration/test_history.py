"""Full-list search returns only visible cards. No files, secrets or signed links."""

from typing import Any

from api_doubles import JOB, auth, make_resume
from httpx import AsyncClient


async def test_private_import_history(api: AsyncClient, sql: Any) -> None:
    sql("""INSERT INTO import_tasks
            (id,owner_id,kind,status,created_at,updated_at,file_id,error,extraction)
            SELECT gen_random_uuid(), 'usr_sara',
                   CASE WHEN i>210 THEN 'linkedin_export' ELSE 'text' END,
                   'ready',NOW()-i*interval '1 second',NOW(),'privatefile','privateerror',
                   '{"name":"privatename"}'::jsonb
            FROM generate_series(1,223) i""")
    url = "/v1/imports/search"
    for term in ("LinkedIn ready", "لينكدين آماده"):
        request = {"query": term, "offset": 10}
        response = await api.post(url, json=request)
        assert response.status_code == 200
        result = response.json()
        assert result["total"] == 13
        assert [r["position"] for r in result["items"]] == [220, 221, 222]
        assert "private" not in response.text
        assert (await api.post(url, json=request, headers=auth("usr_other"))).json()["total"] == 0
        assert (await api.post(url, json=request, headers=auth(scope="openid"))).status_code == 403
    for term in ("privatefile", "privateerror", "privatename"):
        assert (await api.post(url, json={"query": term})).json()["total"] == 0


async def test_across_private_lists(api: AsyncClient, model: Any) -> None:
    model.answers["requirements"] = {"requirements": []}
    model.answers["cover_letter"] = {
        "content": "Dear team, I built payment services with Python and PostgreSQL."
    }
    resume = await make_resume(api)
    rid = resume["id"]
    for path, body, query in (
        ("exports", {"resume_id": rid, "language": "en", "format": "txt"}, "TXT"),
        ("share-links", {"resume_id": rid, "purpose": "یک آگهی"}, "يك اگهي"),
        (
            "cover-letters",
            {"resume_id": rid, "job": {"text": JOB, "title": "Backend Engineer"}, "language": "en"},
            "en",
        ),
        ("facts", {"type": "skill", "payload": {"name": "نرم‌افزار"}}, "نرم افزار"),
    ):
        created = await api.post("/v1/" + path, json=body)
        assert created.is_success, (path, created.text[:100])
        url = f"/v1/{path}/search"
        if path == "cover-letters":
            query = created.json()["content"].split()[0]
        found = await api.post(url, json={"query": query})
        assert found.status_code == 200
        assert found.json()["total"] >= 1, path
        item = found.json()["items"][0]
        assert set(item) == {"id", "title", "at", "position"}
        assert item["id"] == created.json()["id"]
        assert (await api.post(url, json={"query": query}, headers=auth("usr_other"))).json()[
            "total"
        ] == 0
        assert (
            await api.post(url, json={"query": query}, headers=auth(scope="openid"))
        ).status_code == 403
        for invalid in ({"query": "  "}, {"query": "%"}, {"offset": -1}, {"limit": 26}):
            assert (await api.post(url, json={"query": query, **invalid})).status_code == 422


async def test_page_positions_before_filtering(api: AsyncClient, sql: Any) -> None:
    sql("""INSERT INTO facts (id,owner_id,type,payload,provenance,status,created_at,updated_at)
            SELECT gen_random_uuid(), 'usr_sara', 'skill',
                   jsonb_build_object('name', CASE WHEN i>210 THEN 'Python' ELSE 'Java' END),
                   'manual', 'confirmed', NOW()+i*interval '1 second', NOW()
            FROM generate_series(1,223) i""")
    result = await api.post(
        "/v1/facts/search", json={"query": "python", "state": "confirmed", "offset": 10}
    )
    assert result.status_code == 200
    assert result.json()["total"] == 13
    assert [r["position"] for r in result.json()["items"]] == [220, 221, 222]
    assert (
        await api.post("/v1/facts/search", json={"query": "python", "state": "pending"})
    ).json()["total"] == 0


async def test_exports_by_exact_language_role_and_tehran_day_across_pages(api: AsyncClient, sql: Any) -> None:
    rid = (await make_resume(api))["id"]
    sql("UPDATE resumes SET target_job=jsonb_build_object('title', 'Systems Engineer') WHERE id=:rid", rid=rid)
    sql("""INSERT INTO exports
        (id,owner_id,resume_id,template_id,format,language,paper_size,status,created_at,updated_at,file_id)
        SELECT gen_random_uuid(), 'usr_sara', :rid, 'ats_classic_v1', 'pdf',
               CASE WHEN i>12 THEN 'fa' ELSE 'en' END, 'A4', 'completed',
               TIMESTAMPTZ '2026-12-25 20:30:00+00' + i*interval '1 hour', NOW(), 'privatefile'
          FROM generate_series(-1,107) i""", rid=rid)
    url = "/v1/exports/search"
    query = {"query": "Systems Engineer", "language": "en", "from_date": "2026-12-26", "to_date": "2026-12-26"}
    page = (await api.post(url, json=query | {"offset": 10})).json()
    assert page["total"] == 13
    assert [r["position"] for r in page["items"]] == [105, 106, 107]
    assert "privatefile" not in str(page)
    assert (await api.post(url, json=query, headers=auth("usr_other"))).json()["total"] == 0
    assert (await api.post(url, json={"language": "en"})).json()["total"] == 14
    assert (await api.post(url, json=query | {"from_date": "2026-12-27"})).status_code == 422


async def test_export_search_uses_the_version_in_the_file(api: AsyncClient) -> None:
    rid = (await make_resume(api))["id"]
    body = {"resume_id":rid,"language":"en","format":"txt"}
    first = (await api.post("/v1/exports",json=body)).json()
    patch = [{"op":"replace","path":"/basics/headline/en","value":"Logistics manager"}]
    assert (await api.patch(f"/v1/resumes/{rid}",json=patch,headers={"If-Match":'"1"'})).status_code == 200
    second = (await api.post("/v1/exports",json=body)).json()
    rows = (await api.get("/v1/exports")).json()
    assert [f["version_no"] for f in rows] == [2,1]
    match = await api.post("/v1/exports/search",json={"query":"Logistics manager","language":"en"})
    assert [item["id"] for item in match.json()["items"]] == [second["id"]]
    assert "v2" in match.json()["items"][0]["title"]
    assert first["id"] != second["id"]
