"""Links that show one résumé to whoever holds them. The token is shown once; only its hash is kept."""

import asyncio
import hashlib
import hmac
import os
import re
import secrets
import time
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

from py_common.errors import NotFoundException, ValidationException, problem
from sqlalchemy import func, or_, select, text, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from vitrin_api import urls
from vitrin_api.models import Resume, ResumeVersion, ShareLink
from vitrin_api.render.design import without_hidden
from vitrin_api.services.facts import check_claims
from vitrin_api.services.resume_service import ResumeService
from vitrin_api.text import without_contacts

# the free plan, the only one there is
MAX_ACTIVE = 3
MAX_DAYS = 30
_SLUG = re.compile(r"[a-z0-9](?:[a-z0-9-]{2,38})[a-z0-9]")  # shorter than a token, so the two never meet
TRIES, LOCK_MINUTES = 5, 15
OPEN_SECONDS = 3600


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _scrypt(password: str, salt: bytes) -> bytes:
    return hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1, dklen=32)


async def hashed(password: str) -> str:
    salt = secrets.token_bytes(16)
    return f"{salt.hex()}${(await asyncio.to_thread(_scrypt, password, salt)).hex()}"


async def _matches(password: str, kept: str) -> bool:
    salt, _, digest = kept.partition("$")
    return hmac.compare_digest((await asyncio.to_thread(_scrypt, password, bytes.fromhex(salt))).hex(), digest)


def _pass(link: ShareLink, until: int) -> str:
    """Proof that the password was given. A new password makes every older one worthless."""
    secret = os.environ.get("CORE_CLIENT_SECRET", "")
    if not secret:
        raise problem(503, "unavailable", "This link cannot be opened right now")
    key = hashlib.sha256(b"vitrin share link\0" + secret.encode()).digest()
    said = f"{link.id}.{link.password_hash}.{until}"
    return f"{until}.{hmac.new(key, said.encode(), hashlib.sha256).hexdigest()}"


def check_slug(slug: str) -> str:
    slug = slug.strip().lower()
    if not _SLUG.fullmatch(slug) or "--" in slug:
        raise ValidationException("Use 4 to 40 letters a-z, digits and hyphens, with a letter or digit at both ends")
    return slug


def share_url(token: str) -> str:
    return urls.web(f"/r/{token}")


async def create_link(
    session: AsyncSession,
    owner_id: str,
    *,
    resume_id: uuid.UUID | None,
    version_id: uuid.UUID | None,
    fixed: bool,
    days: int,
    allow_download: bool,
    purpose: str | None,
    slug: str | None = None,
    password: str | None = None,
    show_contacts: bool | None = None,
    allow_comments: bool = False,
    card: bool = False,
    by_mail: bool = False,
) -> tuple[ShareLink, str]:
    if days > MAX_DAYS:
        raise problem(403, "quota-exceeded", f"A link can last {MAX_DAYS} days at most", limit=MAX_DAYS)
    if slug and not password:
        raise ValidationException("An address of your own can be guessed, so it needs a password")
    slug = check_slug(slug) if slug else None
    password_hash = await hashed(password) if password else None
    resume, version = await ResumeService(session).resolve(owner_id, resume_id, version_id)
    await check_claims(session, owner_id, resume.id, version.content)
    # one at a time per person, so the count below holds
    await session.execute(text("SELECT pg_advisory_xact_lock(hashtextextended(:k, 0))"), {"k": f"share:{owner_id}"})
    now = datetime.now(UTC)
    active = await session.scalar(
        select(func.count())
        .select_from(ShareLink)
        .where(ShareLink.owner_id == owner_id, ShareLink.revoked_at.is_(None), ShareLink.expires_at > now)
        .where(ShareLink.by_mail.is_(False))
    )
    if not by_mail and (active or 0) >= MAX_ACTIVE:
        raise problem(403, "quota-exceeded", f"Revoke a link first: {MAX_ACTIVE} can be active at a time", limit=MAX_ACTIVE)
    if slug:  # the person's own ended links give their address back
        ended = or_(ShareLink.revoked_at.is_not(None), ShareLink.expires_at <= now)
        await session.execute(
            update(ShareLink).where(ShareLink.slug == slug, ShareLink.owner_id == owner_id, ended).values(slug=None)
        )
    token = secrets.token_urlsafe(32)
    link = ShareLink(
        id=uuid.uuid4(),
        owner_id=owner_id,
        resume_id=resume.id,
        token_hash=_hash(token),
        mode="fixed_version" if fixed or version_id else "latest",
        fixed_version_no=version.version_no if fixed or version_id else None,
        purpose=purpose,
        allow_download=allow_download,
        slug=slug,
        password_hash=password_hash,
        failed_tries=0,
        # Download access and publishing contact details are separate consent decisions.
        show_contacts=show_contacts is True,
        allow_comments=allow_comments,
        card=card,
        by_mail=by_mail,
        view_count=0,
        download_count=0,
        expires_at=now + timedelta(days=days),
    )
    session.add(link)
    try:
        await session.flush()
    except IntegrityError as exc:
        await session.rollback()
        raise problem(409, "address-taken", "This address is not available") from exc
    return link, slug or token


async def own_link(session: AsyncSession, owner_id: str, link_id: uuid.UUID) -> ShareLink:
    link = await session.scalar(
        select(ShareLink).where(ShareLink.id == link_id, ShareLink.owner_id == owner_id).with_for_update()
    )
    if link is None:
        raise NotFoundException("Share link", str(link_id))
    return link


async def _find(session: AsyncSession, token: str, *, lock: bool = False) -> ShareLink:
    stmt = select(ShareLink).where(or_(ShareLink.token_hash == _hash(token), ShareLink.slug == token.lower()))
    link = await session.scalar(stmt.with_for_update() if lock else stmt)
    if link is None:
        raise NotFoundException("This link does not exist")
    return link


async def unlock(session: AsyncSession, token: str, password: str) -> str:
    """The pass for an hour. Five wrong tries close the door for fifteen minutes."""
    link = await _find(session, token, lock=True)
    now = datetime.now(UTC)
    if link.revoked_at or link.expires_at <= now:
        raise problem(410, "share-link-expired", "This link has expired or was withdrawn")
    if link.locked_until and link.locked_until > now:
        raise problem(429, "too-many-tries", "Too many wrong tries. Wait a quarter of an hour.")
    if link.password_hash and not await _matches(password, link.password_hash):
        link.failed_tries += 1
        if link.failed_tries >= TRIES:
            link.failed_tries, link.locked_until = 0, now + timedelta(minutes=LOCK_MINUTES)
        await session.commit()  # the count stays although the answer is an error
        raise problem(403, "wrong-password", "The password is wrong")
    link.failed_tries, link.locked_until = 0, None
    return _pass(link, int(time.time()) + OPEN_SECONDS)


def _let_in(link: ShareLink, given: str | None) -> bool:
    if link.password_hash is None:
        return True
    until, _, _ = (given or "").partition(".")
    if not until.isdigit() or len(until) > 12 or int(until) < time.time():
        return False
    return hmac.compare_digest((given or "").encode(), _pass(link, int(until)).encode())


async def open_link(
    session: AsyncSession, token: str, given: str | None = None
) -> tuple[ShareLink, Resume, ResumeVersion]:
    """What a token shows now. Read from the database every time, so a revoked link stops at once."""
    link = await _find(session, token)
    resume = await session.get(Resume, link.resume_id)
    if link.revoked_at or link.expires_at <= datetime.now(UTC) or resume is None or resume.deleted_at:
        raise problem(410, "share-link-expired", "This link has expired or was withdrawn")
    if not _let_in(link, given):
        raise problem(401, "password-needed", "This link needs a password")
    if link.fixed_version_no is not None:
        version = await session.scalar(
            select(ResumeVersion).where(
                ResumeVersion.resume_id == resume.id, ResumeVersion.version_no == link.fixed_version_no
            )
        )
    else:
        version = await session.get(ResumeVersion, resume.current_version_id)
    if version is None:
        raise problem(410, "share-link-expired", "This link has expired or was withdrawn")
    return link, resume, version


async def count_view(session: AsyncSession, link: ShareLink) -> None:
    """A number and a time; nothing about who looked."""
    await session.execute(
        update(ShareLink)
        .where(ShareLink.id == link.id)
        .values(view_count=ShareLink.view_count + 1, last_viewed_at=func.now(), updated_at=ShareLink.updated_at)
    )


async def count_download(session: AsyncSession, link: ShareLink) -> None:
    await session.execute(
        update(ShareLink)
        .where(ShareLink.id == link.id)
        .values(download_count=ShareLink.download_count + 1, updated_at=ShareLink.updated_at)
    )


def shown_content(link: ShareLink, content: dict[str, Any]) -> dict[str, Any]:
    return recipient_content(content, show_contacts=link.show_contacts)


def recipient_content(content: dict[str, Any], *, show_contacts: bool) -> dict[str, Any]:
    """The résumé without the person's demographics, and without contacts unless the person chose to show them."""
    content = without_hidden(content)
    basics = {k: v for k, v in (content.get("basics") or {}).items() if k not in ("demographics", "avatar_url")}
    if show_contacts:
        return {**content, "basics": basics}
    contacts = basics.get("contacts") or {}
    basics["contacts"] = {k: v for k, v in contacts.items() if k == "links"}
    basics["summary"] = _masked(basics.get("summary"))
    # those who recommend the person did not agree to be reachable for everybody with the link
    referees = [
        {k: _masked(v) for k, v in row.items() if k not in ("email", "phone")}
        for row in content.get("references") or []
        if isinstance(row, dict)
    ]
    return {**content, "basics": basics, **({"references": referees} if referees else {})}


def _masked(value: Any) -> Any:
    if isinstance(value, dict):
        return {k: without_contacts(v) if isinstance(v, str) else v for k, v in value.items()}
    return without_contacts(value) if isinstance(value, str) else value
