"""The other Resana products Vitrin works with: Jaryan's postings, Masir's skills, Jooya's import page.

Their pages' addresses come from Core's registry. Their API addresses are settings, because Core lists none;
without one the feature is off and nothing about it is shown. Only public endpoints are read, so no
person's data is asked for and no authorization of another product is needed.
"""

import os
import re
from typing import Any, Literal

import httpx
import structlog
from py_common.errors import NotFoundException, problem

from vitrin_api.core_client import CoreError, get_core_client

log = structlog.get_logger()

type Partner = Literal["jaryan", "masir", "jooya"]
API = {"jaryan": "JARYAN_API_URL", "masir": "MASIR_API_URL"}
_ID = re.compile(r"[A-Za-z0-9_-]{1,64}")
transport: httpx.AsyncBaseTransport | None = None  # replaced in tests


def api_url(product: str) -> str:
    return os.environ.get(API[product], "").rstrip("/")


async def _read(product: str, path: str) -> Any:
    if not (base := api_url(product)):
        raise problem(503, "source-not-connected", "This source is not connected here")
    try:
        async with httpx.AsyncClient(transport=transport, timeout=5) as client:
            response = await client.get(base + path, headers={"User-Agent": "vitrin-api"})
        if response.status_code in (404, 410, 422):
            raise NotFoundException("This record")
        response.raise_for_status()
        return response.json()
    except (httpx.HTTPError, ValueError) as exc:
        log.warning("partner_unavailable", product=product, error=type(exc).__name__)
        raise problem(503, "source-unavailable", "The other product does not answer right now") from exc


async def job(job_id: str) -> dict[str, Any]:
    """A posting as Jaryan shows it to everyone: ``{id, title, company, status, text, url}``."""
    if not _ID.fullmatch(job_id):
        raise NotFoundException("Job", job_id[:64])
    found = await _read("jaryan", f"/v1/jobs/{job_id}")
    title, company = str(found["title"]), found.get("company") or None
    skills = [str(s) for s in found.get("skills") or []]
    parts = [title, company, found.get("location_city"), found.get("description"), "، ".join(skills)]
    return {
        "id": str(found["id"]),
        "title": title[:255],
        "company": str(company)[:255] if company else None,
        "closed": found.get("status") == "closed" or bool(found.get("closed_at")),
        # some sources let Jaryan keep only a summary; the person should know before comparing
        "summary_only": found.get("description_mode") != "full",
        "published_at": found.get("published_at"),
        "text": "\n".join(str(p) for p in parts if p)[:15_000],
    }


async def skill(skill_id: str) -> dict[str, str]:
    """``{fa, en}``: the name Masir gives a skill."""
    if not _ID.fullmatch(skill_id):
        raise NotFoundException("Skill")
    found = await _read("masir", f"/api/v1/skills/{skill_id}/assessment")
    return {"fa": str(found["skill_name_fa"]), "en": str(found["skill_name_en"])}


async def pages() -> dict[str, dict[str, Any]]:
    """The products a person can be sent to, as Core lists them: ``{id: {name, url}}``."""
    try:
        listed = (await get_core_client().call("GET", "/products"))["items"]
    except CoreError as exc:
        log.warning("products_unavailable", status=exc.status)
        return {}
    ready = {"jaryan": bool(api_url("jaryan")), "masir": bool(api_url("masir")), "jooya": True}
    return {
        p["id"]: {"name": p["name"], "url": str(p["public_url"]).rstrip("/")}
        for p in listed
        if p.get("public_url") and ready.get(p["id"])
    }
