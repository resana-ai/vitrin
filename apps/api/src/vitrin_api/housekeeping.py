"""Hourly job: ``python -m vitrin_api.housekeeping``. Finishes waiting imports and removes what is past its time."""

from datetime import UTC, datetime, timedelta
from typing import Any, cast

import anyio
import structlog
from py_common.events.outbox import OutboxEvent
from sqlalchemy import CursorResult, delete, or_, select
from vitrin_ai.llm import ChatModel

from vitrin_api import open_work, production
from vitrin_api.ai_model import CoreChat
from vitrin_api.consumer import handle
from vitrin_api.core_client import CoreError, get_core_client
from vitrin_api.db import database
from vitrin_api.models import (
    AgentCall,
    AiJob,
    Export,
    ImportTask,
    OpenWork,
    PageMessage,
    ProcessedEvent,
    RateWindow,
    Resume,
    ShareLink,
    UsedChallenge,
)
from vitrin_api.privacy import Sessions
from vitrin_api.services import imports, jobs

log = structlog.get_logger()


async def run(sessions: Sessions, model: ChatModel) -> dict[str, int]:
    now = datetime.now(UTC)
    done = {"imports": 0, "resumes": 0}
    stale = now - timedelta(minutes=15)
    async with sessions() as session:
        waiting = await session.scalars(
            select(ImportTask.id)
            .where(ImportTask.status.in_(("scanning", "parsing")), ImportTask.file_id.is_not(None))
            .order_by(ImportTask.created_at)
            .limit(500)
        )
        for import_id in list(waiting):
            task = await imports.claim(session, import_id, stale=stale)
            if task is not None:
                await imports.read_file(session, task, model)
                done["imports"] += task.status == "ready"

    # the trash is kept for 30 days; its files in Core go first
    async with sessions() as session:
        old = Resume.deleted_at < now - timedelta(days=30)
        for resume_id in list(await session.scalars(select(Resume.id).where(old).limit(500))):
            files = list(
                await session.scalars(
                    select(Export.file_id).where(
                        Export.resume_id == resume_id, Export.file_id.is_not(None)
                    )
                )
            )
            await session.commit()  # no connection waits on Core
            try:
                for file_id in files:
                    await get_core_client().delete_file(str(file_id))
            except CoreError as exc:
                log.warning("resume_not_purged", resume_id=str(resume_id), status=exc.status)
                continue
            # still in the trash: the person may have taken it back meanwhile
            gone = await session.execute(
                delete(Resume).where(Resume.id == resume_id, old).returning(Resume.id)
            )
            done["resumes"] += len(gone.all())
            await session.commit()

    while await open_work.retry_next(sessions, handle):
        pass
    async with sessions.begin() as session:
        for name, model_, expired in (
            ("events", ProcessedEvent, ProcessedEvent.processed_at < now - timedelta(days=7)),
            ("outbox", OutboxEvent, OutboxEvent.published_at < now - timedelta(days=7)),
            ("events_refused", OutboxEvent, OutboxEvent.refused_at < now - timedelta(days=90)),
            ("work_refused", OpenWork, OpenWork.refused_at < now - timedelta(days=90)),
            ("challenges", UsedChallenge, UsedChallenge.expires_at < now),
            ("limits", RateWindow, RateWindow.ends_at < now),
            ("agent_calls", AgentCall, AgentCall.created_at < now - timedelta(days=1)),
            ("ai_jobs", AiJob, AiJob.updated_at < now - jobs.KEEP),
            (
                "messages",
                PageMessage,
                or_(
                    PageMessage.created_at < now - timedelta(days=365),
                    (PageMessage.status == "spam")
                    & (PageMessage.created_at < now - timedelta(days=30)),
                ),
            ),
            (
                "share_links",
                ShareLink,
                or_(
                    ShareLink.revoked_at < now - timedelta(days=90),
                    ShareLink.expires_at < now - timedelta(days=90),
                ),
            ),
        ):
            gone = cast("CursorResult[Any]", await session.execute(delete(model_).where(expired)))
            done[name] = gone.rowcount
    log.info("housekeeping_done", **done)
    return done


async def main() -> None:  # pragma: no cover - run() is tested
    production.prepare()
    try:
        await run(database().session_factory, CoreChat())
    finally:
        await database().close()


if __name__ == "__main__":
    anyio.run(main)
