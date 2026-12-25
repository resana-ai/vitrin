"""PostgreSQL built by the real migrations, and the application in front of it."""

import asyncio
import json
import os
import uuid
from collections.abc import AsyncIterator, Iterator
from typing import Any

import httpx
import pytest
from alembic import command
from api_doubles import AGENT_SCOPES, CORE, ISSUER, KEY, FakeCore, agent_auth, alembic_config, auth, mcp
from fastapi import FastAPI
from model_double import ScriptedModel
from sqlalchemy import create_engine, text
from vitrin_api import ai_model, core_auth, core_client, db
from vitrin_api.main import create_app
from vitrin_api.mcp import server as mcp_server
from vitrin_api.services import preview


@pytest.fixture(scope="session")
def database_url() -> str:
    url = os.environ.get("TEST_DATABASE_URL")
    if not url:
        pytest.fail("Set TEST_DATABASE_URL to an empty PostgreSQL database whose schema the tests may drop")
    return url


@pytest.fixture(scope="session")
def migrated(database_url: str) -> str:
    """Sync address of a schema made by ``alembic upgrade head`` on nothing."""
    sync = database_url.replace("+asyncpg", "+psycopg")
    engine = create_engine(sync, isolation_level="AUTOCOMMIT")
    with engine.connect() as connection:
        connection.execute(text("DROP SCHEMA public CASCADE"))
        connection.execute(text("CREATE SCHEMA public"))
    engine.dispose()
    os.environ["DATABASE_URL"] = database_url
    command.upgrade(alembic_config(), "head")
    return sync


@pytest.fixture
def sql(migrated: str) -> Iterator[Any]:
    """A plain connection beside the application's, on emptied tables."""
    engine = create_engine(migrated, isolation_level="AUTOCOMMIT")
    with engine.connect() as connection:
        names = connection.execute(
            text("SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> 'alembic_version'")
        ).scalars()
        connection.execute(text("TRUNCATE " + ", ".join(f'"{n}"' for n in names) + " CASCADE"))
        yield lambda statement, **params: connection.execute(text(statement), params)
    engine.dispose()


@pytest.fixture
def core(monkeypatch: pytest.MonkeyPatch) -> FakeCore:
    monkeypatch.setenv("CORE_ISSUER", ISSUER)
    monkeypatch.setenv("CORE_API_URL", CORE)
    monkeypatch.setenv("CORE_CLIENT_SECRET", uuid.uuid4().hex)
    monkeypatch.setattr(core_auth, "signing_key", lambda _token: KEY.public_key())
    preview._kept.clear()  # pages drawn for an earlier test
    fake = FakeCore()
    monkeypatch.setattr(core_client, "_client", core_client.CoreClient(httpx.MockTransport(fake)))
    return fake


@pytest.fixture
def model() -> ScriptedModel:
    return ScriptedModel()


@pytest.fixture
async def sessions(sql: Any, database_url: str, monkeypatch: pytest.MonkeyPatch) -> AsyncIterator[Any]:
    monkeypatch.setenv("DATABASE_URL", database_url)
    db.database.cache_clear()
    yield db.database().session_factory
    await db.database().close()
    db.database.cache_clear()


@pytest.fixture
def app(sessions: Any, core: FakeCore, model: ScriptedModel, monkeypatch: pytest.MonkeyPatch) -> FastAPI:
    monkeypatch.setenv("VITRIN_EXTENDED_MCP", "true")
    application = create_app()
    application.dependency_overrides[ai_model.get_model] = lambda: model
    monkeypatch.setattr(mcp_server, "get_model", lambda: model)
    return application


@pytest.fixture
async def api(app: FastAPI) -> AsyncIterator[httpx.AsyncClient]:
    """Signed in as ``usr_sara``. A server error is returned as 500, as a real server does."""
    transport = httpx.ASGITransport(app=app, raise_app_exceptions=False)
    async with httpx.AsyncClient(transport=transport, base_url="http://localhost", headers=auth()) as client:
        yield client


@pytest.fixture
async def use(app: FastAPI) -> AsyncIterator[Any]:
    """The server runs in a task of its own: it has to end in the task it started in, and a fixture does not."""
    started: asyncio.Future[Any] = asyncio.get_running_loop().create_future()
    over = asyncio.Event()

    async def serve() -> None:
        async with mcp(app) as call:
            started.set_result(call)
            await over.wait()

    server = asyncio.create_task(serve())
    await asyncio.wait({server, started}, return_when=asyncio.FIRST_COMPLETED)
    if server.done():
        await server

    async def run(name: str, arguments: dict[str, Any], headers: dict[str, str] | None = None) -> tuple[bool, Any]:
        if headers is None:
            headers = agent_auth(scope=AGENT_SCOPES)  # what Core really gives
        answer = await started.result()("tools/call", {"name": name, "arguments": arguments}, headers)
        assert answer.status_code == 200, answer.text
        result = answer.json()["result"]
        if result.get("isError"):
            return True, result["content"][0]["text"]
        # what Core reads: the answer itself, not wrapped in another object
        assert result["structuredContent"] == json.loads(result["content"][0]["text"]), name
        return False, result["structuredContent"]

    yield run
    over.set()
    await server
