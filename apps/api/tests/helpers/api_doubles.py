"""Signed tokens and a double of Resana Core, for the API tests.

The key pair lives only in this process. ``core_auth`` runs unchanged: only where it fetches Core's
public key from is replaced (``conftest.py``).
"""

import io
import json
import time
import uuid
from collections.abc import AsyncIterator, Callable
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs

import httpx
import jwt
import yaml
from alembic.config import Config
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi import FastAPI
from pypdf import PdfWriter

KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)
OTHER_KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)
ISSUER = "https://core.test"
CORE = "https://core.internal"
ALL = " ".join(
    f"vitrin.{s}"
    for s in (
        "resumes:read resumes:write facts:read facts:write imports:write exports:write letters:write "
        "pages:read pages:write shares:write"
    ).split()
)
MANIFEST: dict[str, Any] = yaml.safe_load(
    (Path(__file__).resolve().parents[4] / "deploy/resana/product.yaml").read_text(encoding="utf-8")
)
# The default MCP server and both published copies must agree.
REGISTERED: dict[str, Any] = yaml.safe_load(
    (Path(__file__).resolve().parents[4] / "deploy/resana/registered/product.yaml").read_text(
        encoding="utf-8"
    )
)
AGENT_SCOPES = " ".join(sorted(scope["name"] for scope in MANIFEST["scopes"] if scope.get("agent")))
OPS = "vitrin.ops:read vitrin.ops:write"


def token(sub: str = "usr_sara", scope: str = ALL, *, key: Any = KEY, **claims: Any) -> str:
    now = int(time.time())
    body = {
        "sub": sub,
        "iss": ISSUER,
        "aud": "resana",
        "iat": now,
        "exp": now + 3600,
        "scope": scope,
        **claims,
    }
    return jwt.encode({k: v for k, v in body.items() if v is not None}, key, algorithm="RS256")


def auth(sub: str = "usr_sara", scope: str = ALL, **claims: Any) -> dict[str, str]:
    return {"Authorization": f"Bearer {token(sub, scope, **claims)}"}


def agent_auth(
    sub: str = "usr_sara", scope: str = ALL, org_id: str | None = "org_1"
) -> dict[str, str]:
    act = {"sub": "agent:rahyar", "agent": "rahyar"}
    return auth(sub, scope, aud="vitrin", token_type="exchanged", act=act, org_id=org_id)


class FakeCore:
    """Answers the platform calls Vitrin makes and remembers them."""

    def __init__(self) -> None:
        self.staff_reply: dict[str, Any] | int | None = None
        self.calls: list[tuple[str, str, Any]] = []
        self.files: dict[str, bytes] = {}
        self.decision = "approval"
        self.down: set[str] = set()  # path prefixes that answer 503
        self.replies: dict[str, tuple[int, Any]] = {}
        self.scan = "clean"
        self.parsed: dict[str, Any] = {"status": "failed"}
        self.length: Callable[[str], int] = lambda html: 1  # how many pages a document makes

    def named(self, path: str) -> list[Any]:
        return [body for _, p, body in self.calls if p.startswith(path)]

    def _store(self, data: bytes) -> str:
        file_id = f"file_{uuid.uuid4().hex[:12]}"
        self.files[file_id] = data
        return file_id

    def __call__(self, request: httpx.Request) -> httpx.Response:
        path = request.url.path
        if path == "/oauth/introspect":
            sent = parse_qs(request.content.decode())
            assert sent["token_type_hint"] == ["access_token"]
            assert request.headers["authorization"].startswith("Basic ")
            if isinstance(self.staff_reply, int):
                return httpx.Response(self.staff_reply)
            claims = jwt.decode(
                sent["token"][0], KEY.public_key(), algorithms=["RS256"], audience="resana"
            )
            grant = {"active": True, "scope": claims["scope"], "sub": claims["sub"]}
            return httpx.Response(
                200, json=self.staff_reply if self.staff_reply is not None else grant
            )
        if path == "/oauth/token":
            assert parse_qs(request.content.decode())["grant_type"] == ["client_credentials"]
            return httpx.Response(200, json={"access_token": "service-token", "expires_in": 300})
        if path.startswith("/blob/"):
            return httpx.Response(200, content=self.files[path.removeprefix("/blob/")])
        assert request.headers["authorization"] == "Bearer service-token"
        path = path.removeprefix("/platform/v1")
        is_json = request.headers.get("content-type", "").startswith("application/json")
        body: Any = json.loads(request.content) if is_json and request.content else request.content
        self.calls.append((request.method, path, body))
        if any(path.startswith(prefix) for prefix in self.down):
            return httpx.Response(503, json={"title": "down", "code": "upstream_unavailable"})
        if path in self.replies:
            status, answer = self.replies[path]
            return httpx.Response(status, json=answer)
        if path == "/files/direct":
            return httpx.Response(
                201, json={"file_id": self._store(uploaded(request)), "scan": "clean"}
            )
        if path == "/documents/render" and "idempotency-key" not in request.headers:  # as Core does
            return httpx.Response(422, json={"detail": "Idempotency-Key is required"})
        if path == "/documents/render" and "application/pdf" in request.headers.get("accept", ""):
            pdf = blank_pdf(self.length(body["html"]))
            return httpx.Response(200, content=pdf, headers={"content-type": "application/pdf"})
        if path == "/documents/render":
            return httpx.Response(201, json={"file_id": self._store(blank_pdf())})
        if path == "/documents/parse":
            return httpx.Response(200, json=self.parsed)
        if path.startswith("/files/"):
            file_id = path.split("/")[2]
            if file_id not in self.files:
                return httpx.Response(404, json={"title": "not found"})
            if request.method == "DELETE":
                del self.files[file_id]
                return httpx.Response(204)
            if path == f"/files/{file_id}":
                return httpx.Response(200, json={"id": file_id, "scan_status": self.scan})
            return httpx.Response(200, json={"url": f"{CORE}/blob/{file_id}"})
        if path in ("/policies/check", "/approvals") and "x-resana-org" not in request.headers:
            return httpx.Response(
                400, json={"code": "org_required", "detail": "name the organization"}
            )
        if path == "/policies/check":
            return httpx.Response(200, json={"decision": self.decision})
        if path == "/approvals":
            return httpx.Response(201, json={"approval_id": "apr_1"})
        if path == "/messages":
            return httpx.Response(
                201, json={"id": "msg_1", "message_id": "msg_1", "status": "sent"}
            )
        if path.startswith("/messages/"):
            return httpx.Response(200, json={"id": "msg_1", "status": "delivered"})
        if path.startswith("/users/"):
            return httpx.Response(
                200, json={"id": path.split("/")[2], "email": "sara@example.com", "orgs": []}
            )
        if path == "/notifications" or path == "/usage" or path.startswith("/dsr/"):
            return httpx.Response(202, json={})
        return httpx.Response(404, json={"title": f"no double for {path}"})


def uploaded(request: httpx.Request) -> bytes:
    """The file of a form, as Core keeps it: without the fields around it."""
    boundary = request.headers["content-type"].partition("boundary=")[2].encode()
    for part in request.content.split(b"--" + boundary):
        head, _, data = part.partition(b"\r\n\r\n")
        if b"filename=" in head:
            return data.removesuffix(b"\r\n")
    raise AssertionError("no file in the form")


def alembic_config() -> Config:
    return Config(str(Path(__file__).resolve().parents[2] / "alembic.ini"))


def blank_pdf(pages: int = 1) -> bytes:
    writer, out = PdfWriter(), io.BytesIO()
    for _ in range(pages):
        writer.add_blank_page(200, 200)
    writer.write(out)
    return out.getvalue()


@asynccontextmanager
async def mcp(app: FastAPI) -> AsyncIterator[Any]:
    """``await call(method, params, headers)`` against ``/mcp/``, with the server's own lifespan running."""
    async with app.router.lifespan_context(app):
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(
            transport=transport, base_url="http://localhost:9320"
        ) as client:

            async def call(
                method: str, params: dict[str, Any], headers: dict[str, str]
            ) -> httpx.Response:
                return await client.post(
                    "/mcp/",
                    json={"jsonrpc": "2.0", "id": 1, "method": method, "params": params},
                    headers={"Accept": "application/json, text/event-stream", **headers},
                )

            yield call


CONTENT: dict[str, Any] = {
    "basics": {
        "full_name": {"fa": "سارا احمدی", "en": "Sara Ahmadi"},
        "headline": {"fa": "مهندس بک‌اند", "en": "Backend Engineer"},
        "summary": {"en": "Builds payment services. Write to sara@example.com"},
        "contacts": {
            "email": "sara@example.com",
            "phone": "+989120000000",
            "location": {"city": {"en": "Tehran"}},
        },
    },
    "experience": [
        {
            "company": {"en": "Example Pay"},
            "position": {"en": "Backend Engineer"},
            "start_date": "2021-01",
            "highlights": [
                {"text": {"en": "Answered support tickets"}},
                {"text": {"en": "Built payment services with Python and PostgreSQL"}},
            ],
        }
    ],
    "skills": [{"name": {"en": "Python"}}, {"name": {"en": "PostgreSQL"}}],
}
JOB = "We are hiring a backend engineer. You need Python, PostgreSQL and Kubernetes, and you will build payment services."


async def make_resume(api: httpx.AsyncClient, **headers: Any) -> dict[str, Any]:
    response = await api.post("/v1/resumes", json={"title": "Main", "content": CONTENT}, **headers)
    assert response.status_code == 201, response.text
    created: dict[str, Any] = response.json()
    return created
