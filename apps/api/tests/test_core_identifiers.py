"""No malformed identifier may leave this process, even on a secondary read."""

from uuid import UUID

import httpx
import pytest
from mcp.server.mcpserver.exceptions import ToolError
from vitrin_api.core_client import CoreClient, CoreError, core_id
from vitrin_api.mcp.address import address

INVALID = ("", ".", "..", "../", "x/../../other", "%2e%2e%2f", "a/b", "a?b", "a#b", "a\\b", "a\nb")


@pytest.mark.parametrize("value", INVALID)
async def test_invalid_identifier_does_not_start_auth_or_send_requests(
    value: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    sent = []
    monkeypatch.setenv("CORE_API_URL", "http://core.invalid")
    monkeypatch.setenv("CORE_CLIENT_SECRET", "in-memory-test-only")

    def record(request: httpx.Request) -> httpx.Response:
        sent.append(request.method)
        raise AssertionError("Invalid identifier reached transport")

    client = CoreClient(httpx.MockTransport(record))
    try:
        with pytest.raises(CoreError, match="user_id"):
            await client.user(value)
        with pytest.raises(CoreError, match="file_id"):
            await client.file_url(value)
        with pytest.raises(CoreError, match="file_id"):
            await client.delete_file(value)
        with pytest.raises(CoreError, match="dsr_id"):
            await client.dsr_result(dsr_id=value, summary={})
        with pytest.raises(ToolError, match="other_id"):
            address("/a/{id}/{other_id}", {"id": "known", "other_id": value})
    finally:
        await client.aclose()
    assert not sent


def test_only_single_opaque_components_are_allowed() -> None:
    assert core_id("sample", "x-A:1.b_c") == "x-A%3A1.b_c"
    assert core_id("uuid", UUID(int=1)) == str(UUID(int=1))
    invalid: list[object] = [None, False, [], {}, 1.25]
    for value in invalid:
        with pytest.raises(CoreError, match="test_id") as error:
            core_id("test_id", value)
        assert error.value.status == 422
    with pytest.raises(ToolError, match="version_id"):
        address("/versions/{version_id}", {})


async def test_encoded_identifier_is_sent_once(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("CORE_API_URL", "http://core.invalid")
    monkeypatch.setenv("CORE_CLIENT_SECRET", "in-memory-test-only")
    paths: list[bytes] = []

    def record(request: httpx.Request) -> httpx.Response:
        paths.append(request.url.raw_path)
        if request.url.path == "/oauth/token":
            return httpx.Response(200, json={"access_token": "memory"})
        return httpx.Response(200, json={"id": "member:42"})

    client = CoreClient(httpx.MockTransport(record))
    try:
        for path in ("missing-leading-slash", "/files/..", "/files//text", "/products/a?details"):
            with pytest.raises(CoreError, match="invalid"):
                await client.call("GET", path)
        assert not paths
        assert (await client.user("member:42"))["id"] == "member:42"
    finally:
        await client.aclose()
    assert paths == [b"/oauth/token", b"/platform/v1/users/member%3A42"]
