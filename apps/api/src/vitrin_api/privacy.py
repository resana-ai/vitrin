"""Everything Vitrin keeps about one person: their copy of it, and its removal."""

import base64
import json
import uuid
from collections.abc import Sequence
from datetime import UTC, date, datetime
from typing import Any

import structlog
from py_common.db.base import Base
from sqlalchemy import delete, func, inspect, select, update
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker
from sqlalchemy.orm import undefer

from vitrin_api import open_work
from vitrin_api.core_client import CoreError, get_core_client, privacy_request_id
from vitrin_api.models import (
    AgentCall,
    AiJob,
    Analysis,
    Badge,
    CoverLetter,
    Export,
    Fact,
    GlossaryTerm,
    ImportTask,
    JobSnapshot,
    Milestone,
    Page,
    PageMessage,
    PageStatDaily,
    Photo,
    PutAwayStep,
    Resume,
    ResumeVersion,
    Sending,
    ShareComment,
    ShareLink,
    Suggestion,
    SupportTicket,
    Tailoring,
)
from vitrin_api.services.contact_service import contact_hash
from vitrin_api.services.pages import unpublish

log = structlog.get_logger()

type Sessions = async_sessionmaker[AsyncSession]

# children before parents; every table with an owner_id is here (a test checks it)
OWNED: tuple[Any, ...] = (
    AgentCall,
    AiJob,
    Suggestion,
    Analysis,
    Export,
    Sending,
    ShareComment,
    ShareLink,
    CoverLetter,
    Tailoring,
    Fact,
    ImportTask,
    JobSnapshot,
    GlossaryTerm,
    Badge,
    Milestone,
    PutAwayStep,
    SupportTicket,
    Page,
    Photo,
    Resume,
)
_SECRET = {"answer", "token_hash", "password_hash", "failed_tries", "sender_contact_hash", "uniques_hll", "spam_score"}
_SECRET |= {"search_text"}  # only another spelling of the title


def _row(row: Base) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for column in inspect(type(row)).columns:
        if column.key in _SECRET:
            continue
        value = getattr(row, column.key)
        if isinstance(value, bytes):
            value = base64.b64encode(value).decode()
        out[column.key] = str(value) if isinstance(value, uuid.UUID) else (
            value.isoformat() if isinstance(value, date | datetime) else value
        )
    return out


async def collect(
    session: AsyncSession, user_id: str | None, emails: Sequence[str] = (), phones: Sequence[str] = ()
) -> dict[str, list[dict[str, Any]]]:
    """A copy in the shape of the tables."""
    found: dict[str, list[dict[str, Any]]] = {}
    if user_id:
        for model in OWNED:
            rows = await session.scalars(select(model).options(undefer("*")).where(model.owner_id == user_id))
            found[model.__tablename__] = [_row(r) for r in rows]
        versions = await session.scalars(
            select(ResumeVersion).join(Resume, Resume.id == ResumeVersion.resume_id).where(Resume.owner_id == user_id)
        )
        found["resume_versions"] = [_row(r) for r in versions]
        for child in (PageMessage, PageStatDaily):
            rows_ = await session.scalars(
                select(child).join(Page, Page.id == child.page_id).where(Page.owner_id == user_id)
            )
            found[child.__tablename__] = [_row(r) for r in rows_]
    tickets, sent = _by_contact(emails, phones)
    if tickets is not None:
        seen = {t["id"] for t in found.get("support_tickets", [])}
        rows = await session.scalars(select(SupportTicket).where(tickets))
        found.setdefault("support_tickets", []).extend(_row(r) for r in rows if str(r.id) not in seen)
    if sent is not None:
        # what this person wrote to others, without saying to whom
        rows = await session.scalars(select(PageMessage).where(sent))
        found["messages_sent"] = [{k: v for k, v in _row(r).items() if k != "page_id"} for r in rows]
    return {name: rows for name, rows in found.items() if rows}


def _by_contact(emails: Sequence[str], phones: Sequence[str]) -> tuple[Any, Any]:
    lower = [e.strip().lower() for e in emails if e]
    hashes = [contact_hash(c) for c in (*emails, *phones) if c]
    return (
        func.lower(SupportTicket.email).in_(lower) if lower else None,
        PageMessage.sender_contact_hash.in_(hashes) if hashes else None,
    )


async def erase(
    sessions: Sessions, user_id: str | None, emails: Sequence[str] = (), phones: Sequence[str] = ()
) -> dict[str, int]:
    """Removes everything, and says how much. Safe to repeat.

    What others can open stops first and at once; the files in Core follow, then the rows. If Core cannot
    delete a file this raises, and the event is handled again.
    """
    counts: dict[str, int] = {}
    if user_id:
        async with sessions.begin() as session:
            page = await session.scalar(select(Page).where(Page.owner_id == user_id).with_for_update())
            if page is not None:
                unpublish(session, page, "account_deleted")
            await session.execute(
                update(ShareLink)
                .where(ShareLink.owner_id == user_id, ShareLink.revoked_at.is_(None))
                .values(revoked_at=datetime.now(UTC))
            )
        async with sessions() as session:
            files = [
                file_id
                for model in (Export, ImportTask)
                for file_id in await session.scalars(
                    select(model.file_id).where(model.owner_id == user_id, model.file_id.is_not(None))
                )
            ]
        for file_id in files:
            await get_core_client().delete_file(str(file_id))
        counts["files"] = len(files)
    async with sessions.begin() as session:
        if user_id:
            await open_work.forget(session, user_id)
            for model in OWNED:
                gone = await session.execute(delete(model).where(model.owner_id == user_id).returning(model.id))
                counts[model.__tablename__] = len(gone.all())
        tickets, sent = _by_contact(emails, phones)
        for name, model_, match in (
            ("support_tickets", SupportTicket, tickets),
            ("messages_sent", PageMessage, sent),
        ):
            if match is not None:
                gone = await session.execute(delete(model_).where(match).returning(model_.id))
                counts[name] = counts.get(name, 0) + len(gone.all())
    return {name: count for name, count in counts.items() if count}


async def answer_request(sessions: Sessions, data: dict[str, Any]) -> None:
    """``core.dsr.requested``: do it, then tell Core what was done."""
    dsr_id = privacy_request_id(data)
    if dsr_id is None:
        return
    subject = data["subject"]
    user_id = subject["user_id"].removeprefix("user:") if subject.get("user_id") else None
    emails, phones = subject.get("emails") or [], subject.get("phones") or []
    core, export_file = get_core_client(), None
    if data["kind"] == "delete":
        counts = await erase(sessions, user_id, emails, phones)
    elif data["kind"] == "access":
        async with sessions() as session:
            copy = await collect(session, user_id, emails, phones)
        counts = {name: len(rows) for name, rows in copy.items()}
        if copy:
            stored = await core.store_file(
                name="vitrin.json",
                content_type="application/json",
                data=json.dumps(copy, ensure_ascii=False, indent=2).encode(),
                purpose="dsr_export",
            )
            export_file = str(stored["file_id"])
    else:
        log.error("dsr_kind_unknown", dsr_id=data.get("dsr_id"))
        return
    answer: dict[str, Any] = {"dsr_id": dsr_id, "summary": {"records": counts}, "export_file_id": export_file}
    try:
        await core.dsr_result(**answer)
    except CoreError as exc:
        if data["kind"] != "delete":
            raise
        # the person's data is gone and stays gone; only the answer is still owed
        await open_work.keep(sessions, open_work.RESULT, answer["dsr_id"], answer, exc)
        return
    log.info("dsr_done", dsr_id=data["dsr_id"], kind=data["kind"])
