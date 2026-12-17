"""Does the longer work for a model: ``python -m vitrin_api.worker``. Any number of these can run at once."""

import os

import anyio
import structlog
from sqlalchemy.exc import SQLAlchemyError

from vitrin_api import production
from vitrin_api.ai_model import CoreChat
from vitrin_api.db import database
from vitrin_api.relay import watch_signals
from vitrin_api.services import jobs

log = structlog.get_logger()


async def _lane(stop: anyio.Event) -> None:
    while not stop.is_set():
        try:
            busy = await jobs.run_once(database().session_factory, CoreChat())
        except (SQLAlchemyError, OSError) as exc:
            log.warning("database_unavailable", error=type(exc).__name__)
            busy = False
        if not busy:
            with anyio.move_on_after(1):
                await stop.wait()


async def main() -> None:  # pragma: no cover - jobs.run_once is tested
    production.prepare()
    stop = anyio.Event()
    lanes = int(os.environ.get("WORKER_CONCURRENCY") or 4)
    try:
        async with anyio.create_task_group() as signals:
            signals.start_soon(watch_signals, stop)
            async with anyio.create_task_group() as tasks:
                for _ in range(lanes):
                    tasks.start_soon(_lane, stop)
                await stop.wait()
                # what is not finished by then is taken by another worker a minute later
                tasks.cancel_scope.deadline = anyio.current_time() + 20
            signals.cancel_scope.cancel()
    finally:
        await database().close()


if __name__ == "__main__":
    anyio.run(main)
