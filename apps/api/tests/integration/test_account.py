"""The signed-in person, their trash and titles, and the copy and removal of what Vitrin keeps."""

import pytest
from api_doubles import ALL, OPS, FakeCore, agent_auth, auth, make_resume
from httpx import AsyncClient

pytestmark = pytest.mark.integration


async def test_me_names_the_person_and_their_workspaces(api: AsyncClient, core: FakeCore) -> None:
    core.replies["/users/usr_sara"] = (
        200,
        {"id": "usr_sara", "name": "Sara Ahmadi", "orgs": [{"id": "org_1", "name": "A", "role": "member"}]},
    )
    me = (await api.get("/v1/me")).json()
    assert me == {
        "id": "usr_sara",
        "name": "Sara Ahmadi",
        "org_id": None,  # the free plan is the person's own until they choose a workspace
        "orgs": [{"id": "org_1", "name": "A"}],
        "is_staff": False,
    }
    assert (await api.get("/v1/me", headers={"X-Resana-Org": "org_1"})).json()["org_id"] == "org_1"
    assert (await api.get("/v1/me", headers={"X-Resana-Org": "org_9"})).json()["org_id"] is None
    assert (await api.get("/v1/me", headers=auth("usr_sara", f"{ALL} {OPS}"))).json()["is_staff"] is True


async def test_the_trash_and_the_title(api: AsyncClient) -> None:
    made = await make_resume(api)
    path = f"/v1/resumes/{made['id']}"
    renamed = await api.put(f"{path}/title", json={"title": "Backend"})
    assert (renamed.json()["title"], renamed.json()["version"]) == ("Backend", made["version"])
    assert (await api.put(f"{path}/title", json={"title": "x"}, headers=auth("usr_reza"))).status_code == 404
    assert (await api.get("/v1/resumes?deleted=true")).json() == []
    assert (await api.delete(path)).status_code == 204
    assert (await api.get("/v1/resumes")).json() == []
    trash = (await api.get("/v1/resumes?deleted=true")).json()
    assert [r["id"] for r in trash] == [made["id"]]
    assert trash[0]["deleted_at"]
    assert (await api.post(f"{path}/undelete")).status_code == 200
    assert (await api.get("/v1/resumes?deleted=true")).json() == []


async def test_a_person_takes_and_removes_their_data(api: AsyncClient) -> None:
    await make_resume(api)
    others = await api.post("/v1/resumes", json={"title": "Reza"}, headers=auth("usr_reza"))
    copy = (await api.get("/v1/me/export")).json()
    assert [r["title"] for r in copy["resumes"]] == ["Main"]
    assert "Sara Ahmadi" in str(copy["resume_versions"])
    for refused in (await api.get("/v1/me/export", headers=agent_auth()), await api.delete("/v1/me/data", headers=agent_auth())):
        assert refused.status_code == 403
    assert (await api.delete("/v1/me/data")).json()["resumes"] == 1
    assert (await api.get("/v1/me/export")).json() == {}
    assert (await api.get(f"/v1/resumes/{others.json()['id']}", headers=auth("usr_reza"))).status_code == 200
