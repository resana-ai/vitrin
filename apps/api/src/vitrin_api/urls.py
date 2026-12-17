"""Addresses people open. Set per deployment, never written into code."""

import os


def web(path: str) -> str:
    return os.environ.get("VITRIN_WEB_URL", "http://localhost:3320").rstrip("/") + path


def page(username: str) -> str:
    return web(f"/p/{username}")
