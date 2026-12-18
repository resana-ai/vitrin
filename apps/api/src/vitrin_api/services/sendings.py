"""A résumé by e-mail. Core sends it, after the person has read the message and said yes. Ten a day."""

import contextlib
import hmac
import json
import os
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

import anyio
import structlog
from py_common.errors import problem
from sqlalchemy import func, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from vitrin_api.core_client import CoreError, core_id, get_core_client
from vitrin_api.models import Resume, ResumeVersion, Sending
from vitrin_api.services import shares

log = structlog.get_logger()

A_DAY = 10
DAYS = 30
UNDELIVERED = ("bounced", "failed", "suppressed", "cancelled", "canceled")
FINAL = ("delivered", *UNDELIVERED)


def letter(message: str, url: str, reply_to: str, *, language: str, locked: bool) -> str:
    """The whole text of the e-mail, exactly as the person sees it before sending."""
    fa = language == "fa"
    out = [message.strip(), ("رزومه:" if fa else "Résumé:") + f" {url}"]
    if locked:
        out.append("رمز این لینک را جداگانه می‌فرستم." if fa else "I will send you the password separately.")
    if reply_to:
        out.append(("جواب به:" if fa else "Reply to:") + f" {reply_to}")
    return "\n\n".join(out)


async def address_of(owner_id: str) -> str:
    return str((await get_core_client().user(owner_id)).get("email") or "")


async def send(
    session: AsyncSession,
    owner_id: str,
    resume: Resume,
    version: ResumeVersion,
    *,
    sending_id: uuid.UUID,
    to: str,
    subject: str,
    message: str,
    language: str,
    allow_download: bool,
    password: str | None,
) -> Sending:
    """``sending_id`` comes from the page, so pressing twice sends once."""
    await session.commit()  # no connection waits on Core
    reply_to = await address_of(owner_id)
    # Scope the fingerprint to this delivery. Keep message text and passwords out of the receipt.
    key = os.environ.get("CORE_CLIENT_SECRET")
    if not key:
        raise problem(503, "mail-disabled", "Email delivery is disabled for Vitrin")
    reviewed = [
        "vitrin.sending.v1", str(sending_id), owner_id, str(resume.id), str(version.id),
        reply_to, to, subject, message, language, allow_download, password,
    ]
    request_tag = hmac.digest(key.encode(), json.dumps(reviewed, separators=(",", ":")).encode(), "sha256").hex()
    await session.execute(text("SELECT pg_advisory_xact_lock(hashtextextended(:k, 0))"), {"k": f"send:{owner_id}"})
    known = await session.get(Sending, sending_id)
    if known is not None:
        if known.owner_id != owner_id:
            raise problem(409, "mail-recheck", "Check delivery before using a new sending ID")
        if not known.request_tag or not hmac.compare_digest(known.request_tag, request_tag):
            raise problem(409, "mail-recheck", "The reviewed message could not be matched to this receipt")
        if known.status in UNDELIVERED:
            raise problem(503, "not-sent", "Review the e-mail before starting a new attempt")
        if known.status == "sending" or not known.message_id:
            raise problem(409, "mail-pending", "Check delivery in Sent e-mails")
        return known
    today = await session.scalar(
        select(func.count())
        .select_from(Sending)
        .where(Sending.owner_id == owner_id, Sending.created_at > datetime.now(UTC) - timedelta(days=1))
    )
    if (today or 0) >= A_DAY:
        raise problem(429, "quota-exceeded", f"{A_DAY} résumés can be sent in a day", limit=A_DAY)
    # the version that is sent stays the one that is read
    link, secret = await shares.create_link(
        session,
        owner_id,
        resume_id=None,
        version_id=version.id,
        fixed=True,
        days=DAYS,
        allow_download=allow_download,
        purpose=to[:100],
        password=password,
        show_contacts=True,
        by_mail=True,
    )
    sending = Sending(
        id=sending_id,
        owner_id=owner_id,
        resume_id=resume.id,
        link_id=link.id,
        version_no=version.version_no,
        recipient=to,
        subject=subject,
        request_tag=request_tag,
        status="sending",
    )
    session.add(sending)
    await session.commit()  # the link must open before the message arrives
    body = letter(message, shares.share_url(secret), reply_to, language=language, locked=password is not None)
    try:
        made = await get_core_client().send_email(
            to=to, subject=subject, body=body, key=f"vitrin-sending-{sending_id}", locale=language
        )
    except CoreError as exc:
        log.warning("resume_not_sent", sending_id=str(sending_id), status=exc.status, code=exc.code)
        sending.status, link.revoked_at = "failed", datetime.now(UTC)
        await session.commit()
        if exc.status == 403:
            raise problem(503, "mail-disabled", "Email delivery is disabled for Vitrin") from exc
        raise problem(503, "not-sent", "The e-mail could not be sent. Try again later.") from exc
    sending.message_id = str(made.get("message_id") or made.get("id") or "") or None
    state = str(made.get("status") or "")
    if not sending.message_id or state in UNDELIVERED:
        sending.status = state if state in UNDELIVERED else "failed"
        link.revoked_at = datetime.now(UTC)
        await session.commit()
        raise problem(503, "not-sent", "Core did not accept the e-mail")
    sending.status = state if state in ("queued", "delivered") else "sent"
    await session.commit()
    return sending


async def refresh(session: AsyncSession, rows: list[Sending]) -> None:
    """Asks Core what became of the newest ones. Without an answer the last known state stays."""
    recent = datetime.now(UTC) - timedelta(days=7)
    open_ = [r for r in rows if r.message_id and r.status not in FINAL and r.created_at > recent][:10]
    if not open_:
        return
    await session.commit()  # no connection waits on Core

    async def ask(row: Sending) -> None:
        with contextlib.suppress(CoreError, KeyError, TypeError):
            made = await get_core_client().call("GET", f"/messages/{core_id('message_id', row.message_id)}", retry=False, timeout=4)
            row.status = str(made["status"])[:20]

    async with anyio.create_task_group() as tasks:
        for row in open_:
            tasks.start_soon(ask, row)


def view(row: Sending) -> dict[str, Any]:
    return {
        "id": str(row.id),
        "resume_id": str(row.resume_id),
        "link_id": str(row.link_id) if row.link_id else None,
        "version_no": row.version_no,
        "to": row.recipient,
        "subject": row.subject,
        "status": row.status,
        "created_at": row.created_at.isoformat(),
    }
