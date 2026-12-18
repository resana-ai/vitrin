"""What GitHub shows to everybody about an account. No sign-in, no key, and only GitHub's own address is called."""

import os
from typing import Any

import httpx
import structlog
from py_common.errors import NotFoundException, ValidationException, problem
from vitrin_import.parsers.github_parser import login_of, projects

log = structlog.get_logger()
MAX_BYTES = 3 * 1024 * 1024


def client() -> httpx.AsyncClient:
    return httpx.AsyncClient(
        base_url=os.environ.get("GITHUB_API_URL", "https://api.github.com"),
        timeout=10,
        follow_redirects=False,
        headers={"Accept": "application/vnd.github+json", "User-Agent": "vitrin-api"},
    )


async def read(account: str) -> tuple[list[dict[str, Any]], dict[str, str]]:
    """``(facts, basics)`` from the public profile and its repositories."""
    login = login_of(account)
    if not login:
        raise ValidationException("Give a GitHub account name or its address")
    try:
        async with client() as http:
            person = await http.get(f"/users/{login}")
            repos = await http.get(f"/users/{login}/repos", params={"type": "owner", "sort": "pushed", "per_page": 100})
        if person.status_code == 404:
            raise NotFoundException("GitHub account")
        for answer in (person, repos):
            if answer.status_code != 200 or len(answer.content) > MAX_BYTES:
                log.warning("github_refused", status=answer.status_code)
                raise problem(503, "github-unavailable", "GitHub does not answer right now. Try again later.")
        profile, rows = person.json(), repos.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise problem(503, "github-unavailable", "GitHub does not answer right now. Try again later.") from exc
    if not isinstance(profile, dict) or not isinstance(rows, list):
        raise problem(503, "github-unavailable", "GitHub does not answer right now. Try again later.")
    basics = {
        "name": str(profile.get("name") or "")[:200],
        "headline": str(profile.get("bio") or "")[:300],
        "city": str(profile.get("location") or "").split(",")[0][:100],
        "url": f"https://github.com/{login}",
    }
    return projects(rows), {k: v for k, v in basics.items() if v}
