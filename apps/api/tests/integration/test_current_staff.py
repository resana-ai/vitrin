import pytest
from httpx import AsyncClient
from api_doubles import OPS, FakeCore, auth

pytestmark = pytest.mark.integration


async def test_role_must_still_be_active_for_both_read_and_write(
    api: AsyncClient, core: FakeCore
) -> None:
    headers = auth("usr_reviewer", OPS)
    read, write = "/v1/ops/reports", "/v1/ops/reports/00000000-0000-0000-0000-000000000001/close"
    assert (await api.get(read, headers=headers)).status_code == 200
    assert (await api.get("/v1/me", headers=headers)).json()["is_staff"]
    for change in (
        {"active": False},
        {"active": 1},
        {"sub": "usr_other"},
        {"scope": ""},
        {"scope": " ".join(scope + "-withdrawn" for scope in OPS.split())},
        {"scope": OPS.split()},
    ):
        core.staff_reply = {"active": True, "sub": "usr_reviewer", "scope": OPS} | change
        assert (await api.get(read, headers=headers)).status_code == 403
        assert not (await api.get("/v1/me", headers=headers)).json()["is_staff"]
        assert (await api.post(write, headers=headers)).status_code == 403
    for status in (307, 503):
        core.staff_reply = status
        assert (await api.get(read, headers=headers)).status_code == 503
        assert (await api.post(write, headers=headers)).status_code == 503
