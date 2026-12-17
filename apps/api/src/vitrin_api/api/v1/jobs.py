"""/v1/ai/tasks: longer work for the assistant. It goes on when the page is closed, and can be cancelled."""

import uuid
from datetime import UTC, datetime
from typing import Annotated, Any

from fastapi import APIRouter, Depends, status
from py_common.errors import problem
from pydantic import BaseModel, Field
from sqlalchemy import select
from vitrin_api.ai_model import Model
from vitrin_api.api.v1.ai import ResumeBuildRequest
from vitrin_api.api.v1.tailor import CreateCoverLetterRequest, TailorRequest
from vitrin_api.core_auth import Principal, check_scope, require_person
from vitrin_api.db import Session
from vitrin_api.limits import limited
from vitrin_api.models import AiJob, CoverLetter
from vitrin_api.paging import Paging
from vitrin_api.services import jobs, tailoring
from vitrin_api.services.resume_service import ResumeService

router = APIRouter(prefix="/v1/ai/tasks", tags=["AI tasks"])

Reader = Annotated[Principal, Depends(require_person("vitrin.resumes:read", human_only=True))]
Writer = Annotated[Principal, Depends(require_person("vitrin.resumes:write", human_only=True))]
Letters = Annotated[Principal, Depends(require_person("vitrin.letters:write", human_only=True))]
ask = [Depends(limited("ai"))]


class TailorTask(TailorRequest):
    id: uuid.UUID


class LetterTask(CreateCoverLetterRequest):
    id: uuid.UUID


class StoryTask(ResumeBuildRequest):
    id: uuid.UUID


class Again(BaseModel):
    without_model: bool = False  # only for matching a job: by rules, without suggested wording


class KeepStory(BaseModel):
    created_at: datetime
    title: str = Field(min_length=1, max_length=255)


class ManualLetter(BaseModel):
    created_at: datetime
    text: str = Field(min_length=1, max_length=10_000)


def _given(body: BaseModel) -> dict[str, Any]:
    return body.model_dump(mode="json", exclude={"id"}, exclude_none=True)


@router.post("/tailor", status_code=status.HTTP_202_ACCEPTED, dependencies=ask)
async def start_tailoring(body: TailorTask, who: Writer, session: Session) -> dict[str, Any]:
    job = await jobs.start(session, who.sub, "tailor", _given(body), id_=body.id, org_id=who.org_id)
    return jobs.view(job)


@router.post("/letter", status_code=status.HTTP_202_ACCEPTED, dependencies=ask)
async def start_letter(body: LetterTask, who: Letters, session: Session) -> dict[str, Any]:
    return jobs.view(await jobs.start(session, who.sub, "letter", _given(body), id_=body.id))


@router.post("/story", status_code=status.HTTP_202_ACCEPTED, dependencies=ask)
async def start_story(body: StoryTask, who: Writer, session: Session) -> dict[str, Any]:
    return jobs.view(await jobs.start(session, who.sub, "story", _given(body), id_=body.id))


@router.get("")
async def list_tasks(who: Reader, session: Session, page: Paging) -> list[dict[str, Any]]:
    """What is waiting, running, stopped, or a draft nobody has kept yet; of the last week."""
    rows = await session.scalars(
        page.of(
            select(AiJob)
            .where(
                AiJob.owner_id == who.sub, AiJob.kind != "import", AiJob.created_at > datetime.now(UTC) - jobs.KEEP
            )
            .order_by(AiJob.created_at.desc(), AiJob.id)
        )
    )
    return [{k: v for k, v in jobs.view(job).items() if k not in ("input", "result")} for job in rows]


@router.get("/{work_id}")
async def get_task(work_id: uuid.UUID, who: Reader, session: Session) -> dict[str, Any]:
    return jobs.view(await jobs.own(session, who.sub, work_id))


@router.post("/{work_id}/cancel")
async def cancel_task(work_id: uuid.UUID, who: Writer, session: Session) -> dict[str, Any]:
    """What was given stays, so the work can be started again."""
    return jobs.view(await jobs.cancel(session, who.sub, work_id))


@router.post("/{work_id}/again", dependencies=ask)
async def start_again(work_id: uuid.UUID, body: Again, who: Writer, session: Session) -> dict[str, Any]:
    return jobs.view(await jobs.again(session, who.sub, work_id, without_model=body.without_model))


@router.delete("/{work_id}", status_code=status.HTTP_204_NO_CONTENT)
async def forget_task(work_id: uuid.UUID, who: Writer, session: Session) -> None:
    await session.delete(await jobs.own(session, who.sub, work_id, lock=True))


@router.post("/{work_id}/keep-story", status_code=status.HTTP_201_CREATED)
async def keep_story(work_id: uuid.UUID, body: KeepStory, who: Writer, session: Session) -> dict[str, str]:
    """Save the exact story the owner reviewed. The task is consumed in the same transaction."""
    check_scope(who, "vitrin.resumes:read")
    task = await jobs.own(session, who.sub, work_id, lock=True)
    content = (task.result or {}).get("content")
    if task.created_at != body.created_at or task.kind != "story" or task.status != "done" or not content:
        raise problem(409, "task-changed", "Review the latest draft before saving")
    resume, _ = await ResumeService(session).create_resume(who.sub, body.title, content=content)
    await session.delete(task)
    return {"id": str(resume.id)}


@router.post("/{work_id}/manual-letter", status_code=status.HTTP_201_CREATED)
async def manual_letter(
    work_id: uuid.UUID, body: ManualLetter, who: Letters, session: Session, model: Model
) -> dict[str, str]:
    """Save one handwritten replacement for a stopped letter. Never submit the text to a model."""
    check_scope(who, "vitrin.resumes:read")
    check_scope(who, "vitrin.resumes:write")
    task = await jobs.own(session, who.sub, work_id, lock=True)
    if (
        task.created_at != body.created_at
        or task.kind != "letter"
        or task.status not in ("failed", "cancelled")
        or await session.get(CoverLetter, work_id) is not None
    ):
        raise problem(409, "task-changed", "Review the latest letter before saving")
    given = CreateCoverLetterRequest.model_validate(task.input)
    letter = await tailoring.write_letter(
        session,
        who.sub,
        resume_id=given.resume_id,
        tailoring_id=given.tailoring_id,
        job=given.job,
        language=given.language,
        tone=given.tone,
        length=given.length,
        model=model,
        text=body.text,
    )
    await session.delete(task)
    return {"id": str(letter.id)}
