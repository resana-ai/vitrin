"""/v1/imports, and /v1/tasks, the older address of an import's progress."""

import asyncio
import json
import uuid
from collections.abc import AsyncGenerator
from typing import Annotated, Any

from fastapi import APIRouter, Depends, File, Form, Header, Query, Request, UploadFile, status
from fastapi.responses import StreamingResponse
from py_common.errors import problem
from pydantic import BaseModel, Field
from sqlalchemy import select
from vitrin_api.ai_model import Model
from vitrin_api.api.v1.facts import view as fact_view
from vitrin_api.api.v1.resumes import summary
from vitrin_api.core_auth import Principal, require_person
from vitrin_api.db import Session, database
from vitrin_api.limits import limited
from vitrin_api.models import AiJob, Fact, ImportTask
from vitrin_api.paging import Paging, listed_page
from vitrin_api.services import imports, jobs
from vitrin_api.services.history import HistoryQuery, HistoryResult, find_history

router = APIRouter(prefix="/v1", tags=["Imports"])

Importer = Annotated[Principal, Depends(require_person("vitrin.imports:write", human_only=True))]


class ApplyBody(BaseModel):
    fact_ids: list[uuid.UUID] | None = Field(default=None, max_length=1000)
    create_resume_title: str | None = Field(default=None, min_length=1, max_length=255)


def view(task: ImportTask) -> dict[str, Any]:
    return {
        "id": str(task.id),
        "task_id": str(task.id),
        "kind": task.kind,
        "status": task.status,
        "error": task.error,
        "extraction": task.extraction,
        "conflicts": task.conflicts,
        "created_at": task.created_at.isoformat(),
    }


@router.post(
    "/imports", status_code=status.HTTP_202_ACCEPTED, dependencies=[Depends(limited("files"))]
)
async def create_import(
    who: Importer,
    session: Session,
    model: Model,
    kind: Annotated[imports.ImportKind, Form()],
    file: Annotated[UploadFile | None, File()] = None,
    text: Annotated[str | None, Form()] = None,
    background: Annotated[bool, Form()] = False,
) -> dict[str, Any]:
    """``background``: answers at once and reads a file or a text afterwards; ``status`` says when it is ready."""
    limit = imports.MAX_ZIP_BYTES if kind == "linkedin_export" else imports.MAX_CV_BYTES
    data = await file.read(limit + 1) if file is not None else None
    if not background or kind not in ("text", "cv_file"):
        return view(await imports.start(session, who.sub, kind, data=data, text=text, model=model))
    task = await imports.start(session, who.sub, kind, data=data, text=text, model=None)
    await session.flush()
    given = {"import_id": str(task.id), **({"text": text} if kind == "text" else {})}
    await jobs.start(session, who.sub, "import", given, id_=task.id)
    return view(task)


@router.get("/imports")
async def list_imports(
    request: Request, who: Importer, session: Session, page: Paging
) -> list[dict[str, Any]]:
    rows = await session.scalars(
        await listed_page(
            request,
            session,
            select(ImportTask)
            .where(ImportTask.owner_id == who.sub)
            .order_by(ImportTask.created_at.desc(), ImportTask.id),
            page,
        )
    )
    return [view(t) for t in rows]


@router.post("/imports/search")
async def find_imports(who: Importer, session: Session, body: HistoryQuery) -> HistoryResult:
    """Search your import history by source and status in Persian or English."""
    return await find_history(session, who.sub, body, "imports")


@router.get("/imports/{import_id}")
async def get_import(import_id: uuid.UUID, who: Importer, session: Session) -> dict[str, Any]:
    task = await imports.own_import(session, who.sub, import_id)
    facts = await session.scalars(
        select(Fact).where(Fact.import_id == task.id).order_by(Fact.created_at)
    )
    return {**view(task), "facts": [fact_view(f) for f in facts]}


@router.post("/imports/{import_id}/retry")
async def retry_import(import_id: uuid.UUID, who: Importer, session: Session) -> dict[str, Any]:
    """For a file that was still being scanned. It is read afterwards; ``status`` says when it is ready."""
    await imports.own_import(session, who.sub, import_id)
    task = await jobs.read_file_again(session, who.sub, import_id)
    if task is None:
        raise problem(409, "import-not-waiting", "This import is not waiting for its file")
    return view(task)


@router.post("/imports/{import_id}/apply")
async def apply_import(
    import_id: uuid.UUID, body: ApplyBody, who: Importer, session: Session
) -> dict[str, Any]:
    task = await imports.own_import(session, who.sub, import_id, lock=True)
    confirmed, resume = await imports.apply(
        session, task, body.fact_ids, title=body.create_resume_title
    )
    return {
        "id": str(task.id),
        "status": task.status,
        "confirmed": [str(f.id) for f in confirmed],
        "resume": summary(resume) if resume else None,
    }


@router.delete("/imports/{import_id}", status_code=status.HTTP_204_NO_CONTENT)
async def discard_import(import_id: uuid.UUID, who: Importer, session: Session) -> None:
    await imports.discard(session, who.sub, import_id)
    reading = await session.get(AiJob, import_id)
    if reading is not None and reading.status in jobs.OPEN:
        reading.status = "cancelled"


@router.get("/tasks/{task_id}", response_model=None)
async def get_task(
    task_id: uuid.UUID,
    who: Importer,
    session: Session,
    accept: Annotated[str | None, Header()] = None,
    sse: Annotated[bool, Query()] = False,
) -> dict[str, Any] | StreamingResponse:
    task = view(await imports.own_import(session, who.sub, task_id))
    if not (sse or (accept and "text/event-stream" in accept)):
        return task

    async def stream() -> AsyncGenerator[str, None]:
        for _ in range(60):
            async with database().session_factory() as fresh:
                row = await fresh.get(ImportTask, task_id)
            if row is None:
                return
            yield f"event: message\ndata: {json.dumps(view(row), ensure_ascii=False)}\n\n"
            if row.status in imports.FINAL:
                yield f"event: done\ndata: {json.dumps({'status': row.status})}\n\n"
                return
            await asyncio.sleep(1)

    return StreamingResponse(
        stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
