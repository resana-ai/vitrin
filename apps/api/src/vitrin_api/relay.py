"""Sends the outbox to Kafka: ``python -m vitrin_api.relay``. At least once; consumers drop repeats by event id."""

import os
import signal
from datetime import UTC, datetime, timedelta
from typing import Protocol

import anyio
import structlog
from aiokafka.errors import (
    KafkaConnectionError,
    MessageSizeTooLargeError,
    RecordListTooLargeError,
    RecordTooLargeError,
)
from py_common.events.outbox import OutboxEvent
from sqlalchemy import ColumnElement, Select, and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker
from sqlalchemy.orm import aliased

from vitrin_api import production
from vitrin_api.db import database
from vitrin_api.open_work import reason

log = structlog.get_logger()

BATCH = 100
CONTENT_TYPE = [("content-type", b"application/cloudevents+json; charset=UTF-8")]


class Producer(Protocol):
    async def send_and_wait(
        self, topic: str, value: bytes, *, key: bytes, headers: list[tuple[str, bytes]]
    ) -> object: ...


# this event will never fit, however often it is sent
TOO_LARGE = (MessageSizeTooLargeError, RecordListTooLargeError, RecordTooLargeError)


def due(*which: ColumnElement[bool]) -> Select[OutboxEvent]:
    """Oldest first. While an event waits for its next try, the later ones of the same record wait behind it."""
    before = aliased(OutboxEvent)
    behind = (
        select(before.id)
        .where(
            before.aggregate_id == OutboxEvent.aggregate_id,
            before.published_at.is_(None),
            before.refused_at.is_(None),
        )
        .where(
            before.retry_at > func.now(),
            or_(
                before.created_at < OutboxEvent.created_at,
                and_(before.created_at == OutboxEvent.created_at, before.id < OutboxEvent.id),
            ),
        )
        .exists()
    )
    return (
        select(OutboxEvent)
        .where(OutboxEvent.published_at.is_(None), OutboxEvent.refused_at.is_(None), *which)
        .where(or_(OutboxEvent.retry_at.is_(None), OutboxEvent.retry_at <= func.now()), ~behind)
        .order_by(OutboxEvent.created_at, OutboxEvent.id)
    )


def set_aside(row: OutboxEvent, exc: Exception) -> None:
    """Refused for good. The row stays, with the reason, and the rest goes on."""
    row.refused_at, row.error = datetime.now(UTC), reason(exc)
    log.error("event_refused_for_good", id=str(row.id), type=row.event_type, reason=row.error)


def hold(row: OutboxEvent, exc: Exception) -> None:
    """Tried again later, for as long as it takes."""
    row.attempts = (row.attempts or 0) + 1
    row.retry_at = datetime.now(UTC) + timedelta(seconds=min(2 ** min(row.attempts, 9), 300))
    row.error = reason(exc)
    log.error(
        "event_held", id=str(row.id), type=row.event_type, tries=row.attempts, reason=row.error
    )


async def relay_once(sessions: async_sessionmaker[AsyncSession], producer: Producer) -> int:
    """One batch in order. A row is marked only after Kafka acknowledged it.

    Kafka away: nothing is marked and it raises. One event that fails is held or set aside, and the others go on."""
    done = 0
    async with sessions.begin() as session:
        # one relay at a time, so that events of one record cannot overtake each other
        await session.execute(
            select(func.pg_advisory_xact_lock(func.hashtextextended("vitrin-relay", 0)))
        )
        for row in (await session.scalars(due().limit(BATCH))).all():
            done += 1
            try:
                await producer.send_and_wait(
                    row.topic,
                    value=row.payload.encode(),
                    key=row.aggregate_id.encode(),
                    headers=CONTENT_TYPE,
                )
            except (OSError, KafkaConnectionError):
                raise
            except TOO_LARGE as exc:
                set_aside(row, exc)
            except Exception as exc:
                hold(row, exc)
                break  # the next round leaves this one out
            else:
                row.published_at = datetime.now(UTC)
    return done


async def watch_signals(stop: anyio.Event) -> None:
    with anyio.open_signal_receiver(signal.SIGTERM, signal.SIGINT) as signals:
        async for _ in signals:
            stop.set()
            return


async def main() -> None:  # pragma: no cover - needs a Kafka broker
    production.prepare()
    bootstrap = os.environ.get("KAFKA_BOOTSTRAP")
    if not bootstrap:
        log.warning("relay_disabled", reason="KAFKA_BOOTSTRAP is not set")
        return
    from aiokafka import AIOKafkaProducer

    producer = AIOKafkaProducer(bootstrap_servers=bootstrap, enable_idempotence=True, acks="all")
    await producer.start()
    stop = anyio.Event()
    try:
        async with anyio.create_task_group() as tasks:
            tasks.start_soon(watch_signals, stop)
            while not stop.is_set():
                try:
                    done = await relay_once(database().session_factory, producer)
                except (OSError, KafkaConnectionError) as exc:
                    log.error("relay_waits", reason=type(exc).__name__)
                    done = 0
                if done == 0:
                    with anyio.move_on_after(1):
                        await stop.wait()
            tasks.cancel_scope.cancel()
    finally:
        await producer.stop()
        await database().close()


if __name__ == "__main__":
    anyio.run(main)
