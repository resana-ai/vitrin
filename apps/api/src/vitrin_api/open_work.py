"""What is owed and could not be done yet: an event that could not be handled, the answer to a privacy request, a
notice. Each has its own row, so nothing is lost while Core is away and one broken row holds up nobody else.

An event and the answer to a privacy request stay open, with an alarm in the log, until they are done: a person's data
may be behind them. Only a notice or a count that Core refuses for good is set aside, with the refusal beside it.
"""

import json
from collections.abc import Awaitable, Callable
from datetime import UTC, datetime, timedelta
from typing import Any

import structlog
from py_common.events.outbox import OutboxEvent
from sqlalchemy import and_, delete, func, or_, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import InterfaceError, OperationalError
from sqlalchemy.exc import TimeoutError as PoolTimeout
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from vitrin_api.core_client import CoreError, get_core_client
from vitrin_api.events import loads
from vitrin_api.models import OpenWork

log = structlog.get_logger()

EVENT, RESULT, NOTICE, USAGE = "event", "result", "notice", "usage"
KINDS = ("deletion", "privacy", "payment", EVENT, NOTICE, USAGE)
DELETIONS = ("core.dsr.requested", "core.user.deleted")
REFUSALS = {
    400,
    403,
    404,
    409,
    410,
    413,
    422,
}  # Core read this very thing and will not take it. Not 401, 408, 429

type Sessions = async_sessionmaker[AsyncSession]
type Handle = Callable[[Sessions, bytes], Awaitable[bool]]


def refused(exc: Exception) -> bool:
    return isinstance(exc, CoreError) and exc.status in REFUSALS


def reason(exc: Exception) -> str:
    """Without the message, which can repeat what a person wrote."""
    return (
        f"{type(exc).__name__} {exc.status} {exc.code}".strip()
        if isinstance(exc, CoreError)
        else type(exc).__name__
    )


async def owe(
    session: AsyncSession, kind: str, id_: str, body: dict[str, Any], exc: Exception
) -> None:
    """In the caller's transaction."""
    aside = refused(exc) and kind in (NOTICE, USAGE)
    await session.execute(
        insert(OpenWork)
        .values(
            id=f"{kind}:{id_}"[:200],
            kind=kind,
            body=body,
            error=reason(exc)[:200],
            next_try_at=datetime.now(UTC) + timedelta(seconds=30),
            refused_at=datetime.now(UTC) if aside else None,
        )
        .on_conflict_do_nothing()
    )
    (log.warning if kind in (NOTICE, USAGE) else log.error)(
        "open_work", kind=kind, type=body.get("type"), reason=reason(exc)
    )


async def keep(
    sessions: Sessions, kind: str, id_: str, body: dict[str, Any], exc: Exception
) -> None:
    async with sessions() as session, session.begin():
        await owe(session, kind, id_, body, exc)


async def notify(sessions: Sessions, **notice: Any) -> bool:
    """A notice in Core's inbox. Never fails the caller. ``False`` when it goes later, or Core refused it."""
    try:
        await get_core_client().notify(**notice)
    except CoreError as exc:
        await keep(sessions, NOTICE, notice["key"], notice, exc)
        return False
    return True


async def receive(sessions: Sessions, handle: Handle, raw: bytes) -> None:
    """One event from Kafka. Afterwards it is handled, or kept here. It raises only when our own database is away, and
    then Kafka gives the event again."""
    try:
        event = loads(raw)
    except ValueError:
        log.error("event_unreadable")
        return
    try:
        await handle(sessions, raw)
    except (OSError, InterfaceError, OperationalError, PoolTimeout):
        raise
    except Exception as exc:
        await keep(sessions, EVENT, event["id"], event, exc)


async def _do(sessions: Sessions, handle: Handle, kind: str, body: dict[str, Any]) -> None:
    core = get_core_client()
    if kind == EVENT:
        await handle(sessions, json.dumps(body).encode())
    elif kind == RESULT:
        await core.dsr_result(**body)
    elif kind == NOTICE:
        await core.notify(**body)
    else:
        await core.report_usage(**body)


async def retry_next(sessions: Sessions, handle: Handle) -> bool:
    """Try the row that waits longest. ``False`` when none is due."""
    async with sessions() as session, session.begin():
        row = await session.scalar(
            select(OpenWork)
            .where(OpenWork.refused_at.is_(None), OpenWork.next_try_at <= datetime.now(UTC))
            .order_by(OpenWork.next_try_at)
            .limit(1)
            .with_for_update(skip_locked=True)
        )
        if row is None:
            return False
        row.attempts += 1
        row.next_try_at = datetime.now(UTC) + timedelta(
            seconds=min(60 * 2 ** min(row.attempts, 6), 3600)
        )
        id_, kind, body, attempts = row.id, row.kind, row.body, row.attempts
    try:
        await _do(sessions, handle, kind, body)
    except Exception as exc:
        aside = refused(exc) and kind in (NOTICE, USAGE)
        async with sessions() as session, session.begin():
            await session.execute(
                update(OpenWork)
                .where(OpenWork.id == id_)
                .values(error=reason(exc)[:200], refused_at=datetime.now(UTC) if aside else None)
            )
        log.error(
            "open_work_still_open",
            kind=kind,
            type=body.get("type"),
            tries=attempts,
            reason=reason(exc),
        )
        return True
    async with sessions() as session, session.begin():
        await session.execute(delete(OpenWork).where(OpenWork.id == id_))
    return True


async def forget(session: AsyncSession, user_id: str) -> None:
    """For an erased person: no notice to them and no event about them comes back. A deletion itself stays open."""
    data = OpenWork.body["data"]
    about = or_(
        data["user_id"].as_string() == user_id, data["resana_user_id"].as_string() == user_id
    )
    await session.execute(
        delete(OpenWork).where(
            or_(
                and_(OpenWork.kind == NOTICE, OpenWork.body["user_id"].as_string() == user_id),
                and_(
                    OpenWork.kind == EVENT,
                    OpenWork.body["type"].as_string().not_in(DELETIONS),
                    about,
                ),
            )
        )
    )


def _kind(kind: str, body: dict[str, Any]) -> str:
    """What a person on call must know: whose data or money waits, or only a notice."""
    type_, data = body.get("type"), body.get("data")
    asked = data.get("kind") if isinstance(data, dict) else None
    if type_ == "core.user.deleted" or (
        type_ == "core.dsr.requested" and asked not in ("access", "export")
    ):
        return "deletion"
    if kind == RESULT or type_ == "core.dsr.requested":
        return "privacy"
    return "payment" if type_ == "core.invoice.paid" else kind


async def measure(session: AsyncSession) -> str:
    """For Prometheus: what waits, what was refused for good, and how long the oldest has waited."""
    work = {(kind, state): 0 for kind in KINDS for state in ("waiting", "refused")}
    ages = [0.0]
    asked = datetime.now(UTC)
    for row in await session.execute(
        select(OpenWork.kind, OpenWork.body, OpenWork.refused_at, OpenWork.created_at).limit(10_000)
    ):
        work[_kind(row.kind, row.body), "refused" if row.refused_at else "waiting"] += 1
        if row.refused_at is None:
            ages.append((asked - row.created_at).total_seconds())
    unsent = OutboxEvent.published_at.is_(None) & OutboxEvent.refused_at.is_(None)
    waiting, refused_, oldest = (
        await session.execute(
            select(
                func.count().filter(unsent),
                func.count().filter(OutboxEvent.refused_at.is_not(None)),
                func.min(OutboxEvent.created_at).filter(unsent),
            )
        )
    ).one()
    if oldest is not None:
        ages.append((asked - oldest).total_seconds())
    lines = [
        "# TYPE vitrin_open_work gauge",
        *(
            f'vitrin_open_work{{kind="{kind}",state="{state}"}} {n}'
            for (kind, state), n in work.items()
        ),
        "# TYPE vitrin_outbox_events gauge",
        f'vitrin_outbox_events{{state="waiting"}} {waiting}',
        f'vitrin_outbox_events{{state="refused"}} {refused_}',
        "# TYPE vitrin_oldest_waiting_seconds gauge",
        f"vitrin_oldest_waiting_seconds {max(ages):.0f}",
    ]
    return "\n".join(lines) + "\n"
