"""Work for a model that takes longer than a page should wait: matching a job, a letter, a draft, reading a text.

A row in ``ai_jobs`` waits for ``vitrin_api.worker``. The worker takes it with a row lock, says every two
seconds that it is alive, and stops when the person cancels. Work of a worker that died is taken again.
"""

import asyncio
import uuid
from collections.abc import Awaitable, Callable
from datetime import UTC, datetime, timedelta
from typing import Any

import anyio
import structlog
from py_common.errors import APIException, NotFoundException, problem
from sqlalchemy import func, or_, select, text, update
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker
from vitrin_ai.llm import AIUnavailable, ChatModel, FactLockFailed
from vitrin_ai.pipeline.resume_builder import ResumeBuilderPipeline

from vitrin_api.core_auth import Principal
from vitrin_api.core_client import CoreError
from vitrin_api.models import AiJob, CoverLetter, ImportTask, Tailoring
from vitrin_api.services import imports, tailoring
from vitrin_api.services.resume_service import check_content

log = structlog.get_logger()

type Sessions = async_sessionmaker[AsyncSession]

OPEN = ("queued", "running")
MAX_OPEN = 3  # for one person
MAX_TRIES = 3
BEAT = 2.0
LOST = timedelta(seconds=60)  # without a sign for this long, its worker is gone
KEEP = timedelta(days=7)
AGENT_WAITS = 20.0  # seconds; Core ends a tool call after 30
SAME = timedelta(minutes=10)
_here: set[asyncio.Task[bool]] = set()


def view(job: AiJob) -> dict[str, Any]:
    return {
        "id": str(job.id),
        "kind": job.kind,
        "status": job.status,
        "step": job.step,
        "done": job.done,
        "total": job.total,
        "error": job.error,
        "input": job.input,
        "result": job.result,
        "created_at": job.created_at.isoformat(),
    }


async def start(
    session: AsyncSession, owner_id: str, kind: str, given: dict[str, Any], *, id_: uuid.UUID, org_id: str | None = None
) -> AiJob:
    """``id_`` comes from the page, so pressing twice starts it once."""
    await session.execute(text("SELECT pg_advisory_xact_lock(hashtextextended(:k, 0))"), {"k": f"ai-job:{owner_id}"})
    known = await session.get(AiJob, id_)
    if known is not None:
        if known.owner_id != owner_id:
            raise problem(409, "already-started", "Start it again with a new id")
        return known
    await _room(session, owner_id)
    job = AiJob(id=id_, owner_id=owner_id, org_id=org_id, kind=kind, status="queued", input=given, done=0, total=0, tries=0)
    session.add(job)
    await session.flush()
    return job


async def for_agent(
    sessions: Sessions, owner_id: str, kind: str, given: dict[str, Any], model: ChatModel, *, org_id: str | None = None
) -> AiJob:
    """The work of one tool call. When it takes longer, the same call within ten minutes brings its result instead of
    doing it twice, and work that failed starts again. A result that was handed over is not handed over again: then the
    person wants a new one."""
    async with sessions.begin() as session:
        await session.execute(
            text("SELECT pg_advisory_xact_lock(hashtextextended(:k, 0))"), {"k": f"ai-job:{owner_id}"}
        )
        recent = await session.scalars(
            select(AiJob)
            .where(
                AiJob.owner_id == owner_id,
                AiJob.kind == kind,
                AiJob.status.in_((*OPEN, "done", "failed")),
                AiJob.created_at > datetime.now(UTC) - SAME,
            )
            .order_by(AiJob.created_at.desc())
        )
        same = [j for j in recent if j.input == given | {"agent": True} and not (j.result or {}).get("told")]
        job = same[0] if same else None
        if job is None:
            id_ = uuid.uuid4()
            job = await start(session, owner_id, kind, given | {"agent": True}, id_=id_, org_id=org_id)
        begins = not same or job.status == "failed"
        if job.status == "failed":
            await _room(session, owner_id)
            _afresh(job)
    if begins:
        # done here at once; a worker takes it when this process ends before it is finished
        work = asyncio.create_task(run_once(sessions, model, only=job.id))
        _here.add(work)
        work.add_done_callback(_here.discard)
        await asyncio.wait({work}, timeout=AGENT_WAITS)
    until = asyncio.get_running_loop().time() + (0 if begins else AGENT_WAITS)
    while True:
        async with sessions.begin() as session:
            job = await own(session, owner_id, job.id, lock=True)
            if job.status == "done":
                job.result = {**(job.result or {}), "told": True}
        if job.status not in OPEN or asyncio.get_running_loop().time() >= until:
            return job
        await asyncio.sleep(1)


async def _room(session: AsyncSession, owner_id: str) -> None:
    waiting = await session.scalar(
        select(func.count()).select_from(AiJob).where(AiJob.owner_id == owner_id, AiJob.status.in_(OPEN))
    )
    if (waiting or 0) >= MAX_OPEN:
        raise problem(429, "too-many-running", f"{MAX_OPEN} tasks are already running", limit=MAX_OPEN)


async def own(session: AsyncSession, owner_id: str, id_: uuid.UUID, *, lock: bool = False) -> AiJob:
    stmt = select(AiJob).where(AiJob.id == id_, AiJob.owner_id == owner_id, AiJob.kind != "import")
    job: AiJob | None = await session.scalar(stmt.with_for_update() if lock else stmt)
    if job is None:
        raise NotFoundException("Task", str(id_))
    return job


async def cancel(session: AsyncSession, owner_id: str, id_: uuid.UUID) -> AiJob:
    job = await own(session, owner_id, id_, lock=True)
    if job.status in OPEN:
        job.status = "cancelled"
    return job


async def again(session: AsyncSession, owner_id: str, id_: uuid.UUID, *, without_model: bool = False) -> AiJob:
    """The same work once more. Matching a job can also be done by rules only."""
    await session.execute(text("SELECT pg_advisory_xact_lock(hashtextextended(:k, 0))"), {"k": f"ai-job:{owner_id}"})
    job = await own(session, owner_id, id_, lock=True)
    if job.status not in ("failed", "cancelled"):
        raise problem(409, "not-stopped", "This task has not stopped")
    await _room(session, owner_id)
    if without_model:
        if job.kind != "tailor":
            raise problem(422, "needs-a-model", "This cannot be done without the assistant")
        job.input = {**job.input, "mode": "conservative"}
    _afresh(job)
    return job


def _afresh(job: AiJob) -> None:
    job.status, job.error, job.step, job.done, job.total, job.tries = "queued", None, None, 0, 0, 0
    job.attempt_id = None


async def read_file_again(session: AsyncSession, owner_id: str, import_id: uuid.UUID) -> ImportTask | None:
    """Reads the file of a waiting import in the background. ``None`` when it does not wait for one."""
    await _room(session, owner_id)
    task = await imports.claim(session, import_id)
    if task is None:
        return None
    given = {"import_id": str(import_id)}
    job = await session.get(AiJob, import_id, with_for_update=True)
    if job is None:
        await start(session, owner_id, "import", given, id_=import_id)
    else:
        job.input = given
        _afresh(job)
    return task


# ---- the worker's side


async def claim(sessions: Sessions, only: uuid.UUID | None = None) -> AiJob | None:
    now = datetime.now(UTC)
    async with sessions.begin() as session:
        job: AiJob | None = await session.scalar(
            select(AiJob)
            .where(
                AiJob.status.in_(OPEN),
                or_(AiJob.status == "queued", AiJob.seen_at < now - LOST),
                *([AiJob.id == only] if only else []),
            )
            .order_by(AiJob.created_at)
            .limit(1)
            .with_for_update(skip_locked=True)
        )
        if job is None:
            return None
        job.tries += 1
        job.attempt_id = uuid.uuid4()
        if job.tries > MAX_TRIES:
            job.status, job.error = "failed", "interrupted"
            if job.kind == "import":
                await _import_failed(session, job, "interrupted")
        else:
            job.status, job.seen_at = "running", now
    return job


async def _alive(sessions: Sessions, job: AiJob, scope: anyio.CancelScope) -> None:
    """Shows that the work goes on; stops it when it was cancelled, erased, or taken by another worker."""
    while True:
        await anyio.sleep(BEAT)
        try:
            async with sessions.begin() as session:
                going = await session.scalar(
                    update(AiJob)
                    .where(AiJob.id == job.id, AiJob.status == "running", AiJob.attempt_id == job.attempt_id)
                    .values(seen_at=datetime.now(UTC))
                    .returning(AiJob.id)
                )
                if going is None and await session.scalar(
                    select(AiJob.id).where(
                        AiJob.id == job.id, AiJob.status == "done", AiJob.attempt_id == job.attempt_id
                    )
                ):
                    return  # The worker may still be reporting usage to Core.
        except (SQLAlchemyError, OSError) as exc:
            log.warning("ai_job_beat_missed", job_id=str(job.id), error=type(exc).__name__)
            continue
        if going is None:
            scope.cancel()
            return


async def run_once(sessions: Sessions, model: ChatModel, *, only: uuid.UUID | None = None) -> bool:
    """Does the oldest waiting work, or the one named. ``False`` when there is none."""
    job = await claim(sessions, only)
    if job is None:
        return False
    if job.status != "running":
        return True
    outcome: dict[str, Any] | None = None
    async with anyio.create_task_group() as tasks:
        tasks.start_soon(_alive, sessions, job, tasks.cancel_scope)
        outcome = await _attempt(sessions, job, model)
        tasks.cancel_scope.cancel()
    if outcome is None:
        log.info("ai_job_stopped", job_id=str(job.id), kind=job.kind)
        return True
    # The successful result and its document have already been committed together.
    if outcome["status"] == "failed":
        async with sessions.begin() as session:
            if await _finish(session, job, outcome) and job.kind == "import":
                await _import_failed(session, job, "other")
    log.info("ai_job_done", job_id=str(job.id), kind=job.kind, status=outcome["status"], error=outcome.get("error"))
    return True


async def _import_failed(session: AsyncSession, job: AiJob, error: str) -> None:
    await session.execute(
        update(ImportTask)
        .where(ImportTask.id == uuid.UUID(job.input["import_id"]), ImportTask.status == "parsing")
        .values(status="failed", error=error)
    )


class _Superseded(Exception):
    """A cancelled, restarted or reclaimed attempt has no result to publish."""


async def _finish(session: AsyncSession, job: AiJob, outcome: dict[str, Any]) -> bool:
    finished = await session.scalar(
        update(AiJob)
        .where(AiJob.id == job.id, AiJob.status == "running", AiJob.attempt_id == job.attempt_id)
        .values(updated_at=datetime.now(UTC), **outcome)
        .returning(AiJob.id)
    )
    if finished is None and outcome["status"] == "done":
        raise _Superseded
    return finished is not None


async def _attempt(sessions: Sessions, job: AiJob, model: ChatModel) -> dict[str, Any] | None:
    async def tell(step: str, done: int = 0, total: int = 0) -> None:
        async with sessions.begin() as session:
            await session.execute(
                update(AiJob)
                .where(AiJob.id == job.id, AiJob.status == "running", AiJob.attempt_id == job.attempt_id)
                .values(step=step, done=done, total=total)
            )

    try:
        async with sessions() as session:
            result = await _KINDS[job.kind](session, job, model, tell)
            done: dict[str, Any] = {"status": "done", "result": result}
            if job.kind == "import":
                done["input"] = {}  # what was read is in the facts now
            # A tailoring reports usage immediately after committing, so it finishes inside _tailor.
            if job.kind != "tailor":
                await _finish(session, job, done)
            await session.commit()
    except _Superseded:
        return None
    except AIUnavailable:
        error = "AI_UNAVAILABLE"
    except FactLockFailed:
        error = "FACT_LOCK_FAILED"
    except APIException as exc:
        error = exc.code[:100]
    except CoreError as exc:
        log.warning("ai_job_core_refused", job_id=str(job.id), status=exc.status, code=exc.code)
        error = "UNAVAILABLE"
    except Exception:
        # one broken task must not stop the worker for everybody else
        log.exception("ai_job_failed", job_id=str(job.id), kind=job.kind)
        error = "INTERNAL"
    else:
        return done
    return {"status": "failed", "error": error}


async def _tailor(session: AsyncSession, job: AiJob, model: ChatModel, tell: tailoring.Tell) -> dict[str, Any]:
    result: dict[str, Any] = {"tailoring_id": str(job.id)}

    async def finish(blocked: list[str]) -> None:
        if blocked:
            result["blocked_paths"] = blocked
        await _finish(session, job, {"status": "done", "result": result})

    if await session.get(Tailoring, job.id) is None:
        given = job.input
        await tailoring.tailor(
            session,
            Principal(sub=job.owner_id, org_id=job.org_id),
            resume_id=uuid.UUID(given["master_id"]),
            job=tailoring.Job(
                text=given.get("job_text"),
                jaryan_job_id=given.get("jaryan_job_id"),
                title=given.get("job_title"),
                company=given.get("company"),
            ),
            language=given["language"],
            mode=given["mode"],
            model=model,
            id_=job.id,
            tell=tell,
            before_commit=finish,
        )
    else:
        await finish([])
    return result


async def _letter(session: AsyncSession, job: AiJob, model: ChatModel, tell: tailoring.Tell) -> dict[str, Any]:
    if await session.get(CoverLetter, job.id) is None:
        given = job.input
        await tailoring.write_letter(
            session,
            job.owner_id,
            resume_id=uuid.UUID(given["resume_id"]) if given.get("resume_id") else None,
            tailoring_id=uuid.UUID(given["tailoring_id"]) if given.get("tailoring_id") else None,
            job=tailoring.Job(**given["job"]) if given.get("job") else None,
            language=given["language"],
            tone=given["tone"],
            length=given["length"],
            model=model,
            id_=job.id,
            tell=tell,
        )
    return {"letter_id": str(job.id)}


async def _story(session: AsyncSession, job: AiJob, model: ChatModel, tell: tailoring.Tell) -> dict[str, Any]:
    """A draft. It stays here until the person keeps it, or for a week."""
    await tell("write")
    made = await ResumeBuilderPipeline().build_from_story(job.input["user_story"], model, None, job.input["language"])
    return {"content": check_content(made.data), "removed": made.removed, "source": made.source}


async def _import(session: AsyncSession, job: AiJob, model: ChatModel, tell: tailoring.Tell) -> dict[str, Any]:
    task = await session.get(ImportTask, uuid.UUID(job.input["import_id"]))
    if task is not None and task.status == "parsing":
        await session.commit()  # no connection waits on Core or a model
        await imports.read(session, task, job.input.get("text"), model)
    return {"import_id": job.input["import_id"]}


_KINDS: dict[str, Callable[[AsyncSession, AiJob, ChatModel, tailoring.Tell], Awaitable[dict[str, Any]]]] = {
    "tailor": _tailor,
    "letter": _letter,
    "story": _story,
    "import": _import,
}
