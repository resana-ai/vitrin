"""The programs refuse to start on local settings in production, and a request has a size limit."""

from collections.abc import AsyncIterator

import pytest
from alembic import command
from api_doubles import alembic_config
from httpx import AsyncClient
from vitrin_api import production
from vitrin_api.main import create_app

pytestmark = pytest.mark.integration

GOOD = {
    "ENVIRONMENT": "production",
    "DATABASE_URL": "postgresql+asyncpg://vitrin:a-long-password@db.internal:5432/vitrin",
    "CORE_ISSUER": "https://core.example.test",
    "CORE_API_URL": "http://core:8000",
    "CORE_CLIENT_SECRET": "x" * 40,
    "KAFKA_BOOTSTRAP": "kafka:9092",
    "VITRIN_WEB_URL": "https://vitrin.example.test",
    "CORS_ORIGINS": "https://vitrin.example.test",
    "LOG_LEVEL": "INFO",
}


def test_complete_settings_are_fit() -> None:
    assert production.unfit(GOOD) == []


def test_nothing_is_asked_outside_production() -> None:
    assert production.unfit({}) == []


@pytest.mark.parametrize(
    ("name", "value"),
    [
        ("DATABASE_URL", ""),
        ("DATABASE_URL", "postgresql+asyncpg://vitrin:vitrin@db:5432/vitrin"),
        ("CORE_ISSUER", "http://localhost:8080"),
        ("CORE_API_URL", ""),
        ("CORE_CLIENT_SECRET", ""),
        ("CORE_CLIENT_SECRET", "vitrin-api-dev-secret"),
        ("KAFKA_BOOTSTRAP", ""),
        ("VITRIN_WEB_URL", "http://localhost:3320"),
        ("CORS_ORIGINS", "https://vitrin.example.test,*"),
        ("LOG_LEVEL", "debug"),
    ],
)
def test_the_api_does_not_start_on_local_settings(monkeypatch: pytest.MonkeyPatch, name: str, value: str) -> None:
    for key, good in (GOOD | {name: value}).items():
        monkeypatch.setenv(key, good)
    with pytest.raises(SystemExit) as refused:
        create_app()
    assert str(refused.value) == f"Not fit for production, set: {name}"


def test_migrations_do_not_start_on_local_settings(monkeypatch: pytest.MonkeyPatch, migrated: str) -> None:
    for key, good in (GOOD | {"CORE_CLIENT_SECRET": "vitrin-api-dev-secret"}).items():
        monkeypatch.setenv(key, good)
    with pytest.raises(SystemExit) as refused:
        command.current(alembic_config())
    assert str(refused.value) == "Not fit for production, set: CORE_CLIENT_SECRET"


async def test_a_request_that_is_too_large_is_refused(api: AsyncClient) -> None:
    answer = await api.post("/v1/resumes", content=b" " * (2 * 1024 * 1024 + 1))
    assert (answer.status_code, answer.json()["code"]) == (413, "FILE_TOO_LARGE")

    async def chunks() -> AsyncIterator[bytes]:
        for _ in range(30):
            yield b" " * 100_000

    assert (await api.post("/v1/resumes", content=chunks())).status_code == 413


async def test_answers_are_not_cached_or_guessed_at(api: AsyncClient) -> None:
    headers = (await api.get("/livez")).headers
    assert (headers["cache-control"], headers["x-content-type-options"]) == ("no-store", "nosniff")
