"""With ``ENVIRONMENT=production`` the programs refuse to start on settings that are missing, local or an example."""

import os
from collections.abc import Mapping
from urllib.parse import urlsplit

import structlog

LEVELS = {"DEBUG": 10, "INFO": 20, "WARNING": 30, "ERROR": 40}


def unfit(env: Mapping[str, str]) -> list[str]:
    """The names of the settings to correct, never their values; empty outside production."""
    if env.get("ENVIRONMENT") != "production":
        return []
    wrong = []
    try:
        database = urlsplit(env.get("DATABASE_URL", ""))
        fit = bool(database.hostname and database.password and database.password != database.username)
    except ValueError:
        fit = False
    if not fit:
        wrong.append("DATABASE_URL")
    origins = [o.strip() for o in env.get("CORS_ORIGINS", "").split(",") if o.strip()]
    for name, addresses in (
        ("CORE_ISSUER", [env.get("CORE_ISSUER", "")]),
        ("VITRIN_WEB_URL", [env.get("VITRIN_WEB_URL", "")]),
        ("CORS_ORIGINS", origins),
    ):
        if not all(address.startswith("https://") for address in addresses):
            wrong.append(name)
    if not env.get("CORE_API_URL"):
        wrong.append("CORE_API_URL")
    secret = env.get("CORE_CLIENT_SECRET", "")
    if len(secret) < 16 or secret.endswith("dev-secret"):
        wrong.append("CORE_CLIENT_SECRET")
    if not env.get("KAFKA_BOOTSTRAP"):  # without it no request to erase a person arrives
        wrong.append("KAFKA_BOOTSTRAP")
    if env.get("LOG_LEVEL", "INFO").upper() == "DEBUG":
        wrong.append("LOG_LEVEL")
    return wrong


def prepare() -> None:
    """The first thing every program does."""
    if wrong := unfit(os.environ):
        raise SystemExit(f"Not fit for production, set: {', '.join(wrong)}")
    level = LEVELS.get(os.environ.get("LOG_LEVEL", "INFO").upper(), LEVELS["INFO"])
    structlog.configure(wrapper_class=structlog.make_filtering_bound_logger(level))
