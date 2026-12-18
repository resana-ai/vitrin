"""The public page. It shows one pinned version of one résumé, and only while its row says so."""

import re
import uuid
from datetime import UTC, date, datetime, timedelta
from typing import Any, Literal
from zoneinfo import ZoneInfo

from py_common.errors import NotFoundException, ValidationException, problem
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from vitrin_api import urls
from vitrin_api.models import Badge, Page, PageStatDaily, ResumeVersion
from vitrin_api.render.design import without_hidden
from vitrin_api.services.facts import check_claims
from vitrin_api.services.outbox import publish as announce
from vitrin_api.services.resume_service import ResumeService
from vitrin_api.text import localized, without_contacts

type Visibility = Literal["public", "unlisted"]
LIVE = ("published", "unlisted")
TEHRAN = ZoneInfo("Asia/Tehran")
_USERNAME = re.compile(r"[a-z0-9](?:[a-z0-9-]{1,28})[a-z0-9]")
RESERVED = frozenset(
    "about account admin api app apps assets auth badge blog contact core dashboard docs editor export exports facts "
    "favicon health help home import imports jobs legal livez login logout manager mcp methodology news ops page "
    "page-builder pages press pricing privacy profile public readyz reports resana resume resumes robots root search "
    "security settings share signin signup sitemap static status support system tailor team templates terms user users "
    "vitrin www".split()
)


def check_username(username: str) -> str:
    username = username.strip().lower()
    if not _USERNAME.fullmatch(username) or "--" in username:
        raise ValidationException("Use 3 to 30 letters a-z, digits and hyphens, with a letter or digit at both ends")
    if username in RESERVED:
        raise problem(409, "username-unavailable", "This address is not available")
    return username


async def own_page(session: AsyncSession, owner_id: str, *, lock: bool = False) -> Page | None:
    stmt = select(Page).where(Page.owner_id == owner_id)
    return await session.scalar(stmt.with_for_update() if lock else stmt)


async def save_page(
    session: AsyncSession,
    owner_id: str,
    *,
    username: str,
    theme: str,
    contact_enabled: bool,
    config: dict[str, Any],
    resume_id: uuid.UUID | None,
) -> Page:
    username = check_username(username)
    if resume_id is not None:
        await ResumeService(session).get_resume(owner_id, resume_id)
    page = await own_page(session, owner_id, lock=True)
    if page is None:
        page = Page(id=uuid.uuid4(), owner_id=owner_id, status="draft", indexable=False)
        session.add(page)
    page.username, page.theme, page.contact_enabled, page.config = username, theme, contact_enabled, config
    if resume_id is not None:
        page.resume_id = resume_id
    try:
        await session.flush()
    except IntegrityError as exc:
        await session.rollback()
        raise problem(409, "username-unavailable", "This address is not available") from exc
    return page


async def prepare_publish(session: AsyncSession, page: Page, resume_id: uuid.UUID | None = None) -> ResumeVersion:
    """The version that would go public, or why the page cannot be published."""
    if page.status == "suspended":
        raise problem(403, "page-suspended", "This page is suspended")
    chosen = resume_id or page.resume_id
    if chosen is None:
        masters = await ResumeService(session).list_resumes(page.owner_id, kind="master", limit=2)
        if len(masters) != 1:
            raise problem(422, "page-incomplete", "Choose the résumé this page shows")
        chosen = masters[0].id
    try:
        _, version = await ResumeService(session).current(page.owner_id, chosen)
    except NotFoundException as exc:
        if resume_id is not None:
            raise
        raise problem(422, "page-incomplete", "The résumé of this page was deleted. Choose another.") from exc
    await check_claims(session, page.owner_id, chosen, version.content)
    basics = version.content.get("basics") or {}
    if not localized(basics.get("full_name"), "fa").strip():
        raise problem(422, "page-incomplete", "Add your name to the résumé first")
    return version


def publish(session: AsyncSession, page: Page, version: ResumeVersion, visibility: Visibility, indexable: bool) -> None:
    page.status = "published" if visibility == "public" else "unlisted"
    page.indexable = indexable and visibility == "public"
    page.resume_id, page.published_version_id = version.resume_id, version.id
    page.published_at = datetime.now(UTC)
    announce(
        session,
        "vitrin.page.published",
        page.id,
        {
            "page_id": str(page.id),
            "owner_id": page.owner_id,
            "visibility": visibility,
            "indexable": page.indexable,
            "languages": _languages(version.content),
        },
    )


def unpublish(
    session: AsyncSession, page: Page, reason: Literal["owner", "suspended", "account_deleted"]
) -> None:
    """The page answers 410 from the moment this commits: nothing about it is cached."""
    was_live = page.status in LIVE
    page.status = "suspended" if reason == "suspended" else "unpublished"
    page.indexable = False
    page.published_version_id = None
    if was_live:
        announce(
            session,
            "vitrin.page.unpublished",
            page.id,
            {"page_id": str(page.id), "owner_id": page.owner_id, "reason": reason},
        )


def _languages(content: dict[str, Any]) -> list[str]:
    name = (content.get("basics") or {}).get("full_name")
    return [lang for lang in ("fa", "en") if isinstance(name, dict) and name.get(lang)] or ["fa"]


async def live_page(session: AsyncSession, username: str) -> Page:
    page = await session.scalar(select(Page).where(Page.username == username.strip().lower()))
    if page is None or page.status == "draft":
        raise NotFoundException("This page does not exist")
    if page.status not in LIVE or page.published_version_id is None:
        raise problem(410, "page-gone", "This page is no longer available")
    return page


async def public_view(session: AsyncSession, page: Page, language: str) -> dict[str, Any]:
    """What a visitor sees: a fixed list of fields, never the résumé itself."""
    version = await session.get(ResumeVersion, page.published_version_id)
    content = without_hidden(version.content) if version else {}
    basics = content.get("basics") or {}
    contacts = basics.get("contacts") or {}
    location = contacts.get("location")

    def say(value: Any) -> str:
        return without_contacts(localized(value, language))

    def rows(section: str) -> list[dict[str, Any]]:
        return [item for item in content.get(section) or [] if isinstance(item, dict)]

    def highlights(item: dict[str, Any]) -> list[str]:
        texts = (say(h.get("text") if isinstance(h, dict) else h) for h in item.get("highlights") or [])
        return [t for t in texts if t]

    def dates(item: dict[str, Any]) -> dict[str, str]:
        return {key: str(item.get(key) or "") for key in ("start_date", "end_date")}

    badges = await session.scalars(
        select(Badge).where(Badge.owner_id == page.owner_id, Badge.shown, Badge.revoked.is_(False))
    )
    return {
        "username": page.username,
        "url": urls.page(page.username),
        "theme": page.theme,
        "contact_enabled": page.contact_enabled,
        "indexable": page.indexable,
        "language": language,
        "profile": {
            "full_name": say(basics.get("full_name")),
            "headline": say(basics.get("headline")),
            "summary": say(basics.get("summary")),
            "city": say(location.get("city")) if isinstance(location, dict) else "",
            "contacts": {"has_email": bool(contacts.get("email")), "has_phone": bool(contacts.get("phone"))},
            "experience": [
                {
                    "company": say(item.get("company")),
                    "position": say(item.get("position") or item.get("title")),
                    **dates(item),
                    "highlights": highlights(item),
                }
                for item in rows("experience")
            ],
            "education": [
                {**{k: say(item.get(k)) for k in ("institution", "degree", "field_of_study")}, **dates(item)}
                for item in rows("education")
            ],
            "projects": [
                {"name": say(item.get("name")), "description": say(item.get("description")), "highlights": highlights(item)}
                for item in rows("projects")
            ],
            "certificates": [
                {"name": say(item.get("name")), "issuer": say(item.get("issuer"))} for item in rows("certificates")
            ],
            "skills": [
                name
                for s in content.get("skills") or []
                if (name := say(s.get("name") if isinstance(s, dict) else s))
            ],
        },
        "badges": [{"source": b.source, "kind": b.kind, "url": b.url} for b in badges],
    }


async def require_page(session: AsyncSession, owner_id: str, page_id: uuid.UUID | None = None) -> Page:
    page = await own_page(session, owner_id, lock=True)
    if page is None or (page_id is not None and page.id != page_id):
        raise NotFoundException("Page", str(page_id or "me"))
    return page


def _today() -> date:
    return datetime.now(TEHRAN).date()


async def count_visit(session: AsyncSession, page: Page) -> None:
    await session.execute(
        insert(PageStatDaily)
        .values(id=uuid.uuid4(), page_id=page.id, stat_date=_today(), views_count=1, referrers={})
        .on_conflict_do_update(
            constraint="uq_page_stat_day", set_={"views_count": PageStatDaily.views_count + 1, "updated_at": func.now()}
        )
    )


async def visits(session: AsyncSession, owner_id: str, days: int = 30) -> dict[str, Any]:
    first = _today() - timedelta(days=days - 1)
    of_page = select(PageStatDaily).join(Page, Page.id == PageStatDaily.page_id).where(Page.owner_id == owner_id)
    total = await session.scalar(select(func.coalesce(func.sum(of_page.subquery().c.views_count), 0)))
    rows = await session.scalars(of_page.where(PageStatDaily.stat_date >= first))
    counted = {row.stat_date: row.views_count for row in rows}
    series = [first + timedelta(days=i) for i in range(days)]
    return {
        "total": int(total or 0),
        "recent": sum(counted.values()),
        "days": [{"date": day.isoformat(), "visits": counted.get(day, 0)} for day in series],
    }
