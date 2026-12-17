"""Reads the events Vitrin subscribes to: ``python -m vitrin_api.consumer``.

An event's id is recorded in the transaction of its effect, so a repeat changes nothing.
"""

import os
import uuid
from datetime import UTC, datetime
from typing import Any

import anyio
import structlog
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from vitrin_api import open_work, privacy, production
from vitrin_api.core_client import privacy_user_id
from vitrin_api.db import database
from vitrin_api.events import loads, topic_of
from vitrin_api.models import Badge, Milestone, ProcessedEvent
from vitrin_api.relay import watch_signals

log = structlog.get_logger()

SUBSCRIBED = (
    "core.dsr.requested",
    "core.user.deleted",
    "core.consent.revoked",
    "core.entitlement.changed",
    "tik.credential.issued",
    "tik.credential.revoked",
    "tavan.badge.issued",
    "tavan.badge.revoked",
    "masir.milestone.completed",
)
TOPICS = tuple(sorted({topic_of(type_) for type_ in SUBSCRIBED}))


async def _apply(
    session: AsyncSession, sessions: privacy.Sessions, type_: str, data: dict[str, Any], at: datetime
) -> None:
    if type_ == "core.dsr.requested":
        await privacy.answer_request(sessions, data)
    elif type_ == "core.user.deleted":
        counts = await privacy.erase(sessions, privacy_user_id(data["user_id"]))
        log.info("user_erased", records=sum(counts.values()))
    elif type_ in ("core.consent.revoked", "core.entitlement.changed"):
        # Vitrin holds no consent grants, and asks Core for the plan each time it matters
        log.info("event_noted", type=type_)
    elif type_ in ("tik.credential.issued", "tavan.badge.issued"):
        source, ref = _ref(type_, data)
        kind = data.get("type") or data.get("achievement_id")
        await session.execute(
            insert(Badge)
            .values(
                owner_id=str(data["user_id"]),
                source=source,
                ref=ref,
                kind=str(kind)[:100] if kind else None,
                url=str(data["verify_url"])[:500] if data.get("verify_url") else None,
                revoked=False,
                shown=False,
            )
            .on_conflict_do_nothing(constraint="uq_badge_ref")
        )
    elif type_ == "masir.milestone.completed":
        await session.execute(
            insert(Milestone)
            .values(
                owner_id=str(data["user_id"]),
                roadmap_id=uuid.UUID(str(data["roadmap_id"])),
                milestone_id=uuid.UUID(str(data["milestone_id"])),
                skill_ids=[str(i) for i in data.get("skill_ids") or []],
                finished_at=at,
                settled=False,
            )
            .on_conflict_do_nothing(index_elements=["milestone_id"])
        )
    elif type_ in ("tik.credential.revoked", "tavan.badge.revoked"):
        # kept as revoked, so that an "issued" event arriving late cannot bring it back
        source, ref = _ref(type_, data)
        await session.execute(
            insert(Badge)
            .values(owner_id=str(data["user_id"]), source=source, ref=ref, revoked=True, shown=False)
            .on_conflict_do_update(constraint="uq_badge_ref", set_={"revoked": True, "shown": False})
        )


def _time(event: dict[str, Any]) -> datetime:
    try:
        return datetime.fromisoformat(str(event["time"]))
    except (KeyError, ValueError):
        return datetime.now(UTC)


def _ref(type_: str, data: dict[str, Any]) -> tuple[str, str]:
    return type_.split(".")[0], str(data["credential_id"] if type_.startswith("tik.") else data["badge_id"])


async def handle(sessions: privacy.Sessions, raw: bytes) -> bool:
    """``False`` for a repeat or an event Vitrin does not read."""
    event = loads(raw)
    if event["type"] not in SUBSCRIBED:
        return False
    async with sessions.begin() as session:
        new = await session.scalar(
            insert(ProcessedEvent).values(id=event["id"]).on_conflict_do_nothing().returning(ProcessedEvent.id)
        )
        if new is None:
            return False
        await _apply(session, sessions, event["type"], event.get("data") or {}, _time(event))
    log.info("event_processed", type=event["type"], event_id=event["id"])
    return True


async def handle_until_done(sessions: privacy.Sessions, raw: bytes, stop: anyio.Event) -> bool:
    """Afterwards the event is handled, or kept in ``open_work``: a request to erase someone must not be lost, and must
    not hold up the others. It waits only while our own database is away. ``False`` when told to stop."""
    delay = 1.0
    while not stop.is_set():
        try:
            await open_work.receive(sessions, handle, raw)
        except (OSError, SQLAlchemyError) as exc:
            log.warning("event_retry", error=type(exc).__name__, seconds=delay)
        else:
            return True
        with anyio.move_on_after(delay):
            await stop.wait()
        delay = min(delay * 2, 60)
    return False


async def main() -> None:  # pragma: no cover - needs a Kafka broker
    production.prepare()
    bootstrap = os.environ.get("KAFKA_BOOTSTRAP")
    if not bootstrap:
        log.warning("consumer_disabled", reason="KAFKA_BOOTSTRAP is not set")
        return
    from aiokafka import AIOKafkaConsumer

    consumer = AIOKafkaConsumer(
        *TOPICS,
        bootstrap_servers=bootstrap,
        group_id="vitrin-api",
        enable_auto_commit=False,
        auto_offset_reset="earliest",
    )
    await consumer.start()
    stop = anyio.Event()
    try:
        async with anyio.create_task_group() as tasks:
            tasks.start_soon(watch_signals, stop)
            while not stop.is_set():
                batch = await consumer.getmany(timeout_ms=500, max_records=20)
                done = [
                    await handle_until_done(database().session_factory, record.value, stop)
                    for records in batch.values()
                    for record in records
                ]
                if batch and all(done):
                    await consumer.commit()
                await open_work.retry_next(database().session_factory, handle)
            tasks.cancel_scope.cancel()
    finally:
        await consumer.stop()
        await database().close()


if __name__ == "__main__":
    anyio.run(main)
