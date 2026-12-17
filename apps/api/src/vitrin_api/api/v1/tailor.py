"""/v1/ai/tailor, /v1/tailorings and /v1/cover-letters."""

import uuid
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, Response, status
from py_common.errors import NotFoundException, problem
from pydantic import BaseModel, Field
from sqlalchemy import select
from vitrin_ai.lexicon import fold
from vitrin_api.ai_model import Model
from vitrin_api.core_auth import Principal, check_scope, require_person
from vitrin_api.db import Session
from vitrin_api.services.history import HistoryQuery, HistoryResult, find_history
from vitrin_api.limits import limited
from vitrin_api.models import CoverLetter, JobSnapshot, Tailoring
from vitrin_api.paging import Paging
from vitrin_api.services import exports, facts, quota, tailoring
from vitrin_api.services.resume_service import ResumeService

router = APIRouter(prefix="/v1", tags=["Tailoring & Cover Letters"])

Reader = Annotated[Principal, Depends(require_person("vitrin.resumes:read"))]
Tailor = Annotated[Principal, Depends(require_person("vitrin.resumes:write"))]
Letters = Annotated[Principal, Depends(require_person("vitrin.letters:write"))]
Writer = Annotated[Principal, Depends(require_person("vitrin.letters:write", human_only=True))]
FactWriter = Annotated[Principal, Depends(require_person("vitrin.facts:write", human_only=True))]


class TailorRequest(BaseModel):
    master_id: uuid.UUID
    job_text: str | None = Field(default=None, min_length=30, max_length=15_000)
    jaryan_job_id: str | None = Field(default=None, max_length=64)
    job_title: str | None = Field(default=None, max_length=255)
    company: str | None = Field(default=None, max_length=255)
    language: Literal["fa", "en"] = "en"
    mode: Literal["conservative", "balanced"] = "conservative"


class CreateCoverLetterRequest(BaseModel):
    tailoring_id: uuid.UUID | None = None
    resume_id: uuid.UUID | None = None
    job: tailoring.Job | None = None
    language: Literal["fa", "en"] = "en"
    tone: Literal["formal", "friendly"] = "formal"
    length: Literal["short", "standard"] = "standard"
    text: str | None = Field(default=None, min_length=1, max_length=10_000)  # the person wrote it; no model is asked


class LetterText(BaseModel):
    content: str = Field(min_length=1, max_length=10_000)


class SkillChoices(BaseModel):
    skills: list[Annotated[str, Field(min_length=1, max_length=128)]] = Field(min_length=1, max_length=100)


def view(row: Tailoring, job: JobSnapshot, known: set[str] | None = None) -> dict[str, Any]:
    candidates = tailoring.offered_skills(row, job)
    matched = {word for word in candidates if known and fold(word) in known}
    coverage = row.coverage
    if matched:
        # Overlay current confirmations without persisting them into the historical
        # snapshot. Removing a fact immediately removes that evidence here too.
        coverage = {
            **coverage,
            "have": sorted(set(coverage["have"]) | matched),
            "maybe": [word for word in coverage["maybe"] if word not in matched],
        }
    return {
        "tailoring_id": str(row.id),
        "job_snapshot_id": str(job.id),
        "job_title": job.title,
        "company": job.company,
        "jaryan_job_id": job.source_ref if job.source == "jaryan" else None,
        "master_id": str(row.master_id),
        "variant_id": str(row.variant_id),
        "mode": row.mode,
        "language": row.language,
        "coverage": coverage,
        "requirements": job.requirements,
        "confirmed_from_facts": sorted(matched),
        "needs_confirmation": [word for word in candidates if word not in matched],
        "changes": row.changes,
        "created_at": row.created_at.isoformat(),
    }


def letter_view(letter: CoverLetter) -> dict[str, Any]:
    return {
        "id": str(letter.id),
        "resume_id": str(letter.resume_id),
        "tailoring_id": str(letter.tailoring_id) if letter.tailoring_id else None,
        "language": letter.language,
        "tone": letter.tone,
        "length": letter.length,
        "content": letter.content,
        "fact_refs": letter.fact_refs,
        "created_at": letter.created_at.isoformat(),
    }


@router.post("/ai/tailor", status_code=status.HTTP_201_CREATED, dependencies=[Depends(limited("ai"))])
async def tailor_resume(body: TailorRequest, who: Tailor, session: Session, model: Model) -> dict[str, Any]:
    row, job, blocked = await tailoring.tailor(
        session,
        who,
        resume_id=body.master_id,
        job=tailoring.Job(
            text=body.job_text, jaryan_job_id=body.jaryan_job_id, title=body.job_title, company=body.company
        ),
        language=body.language,
        mode=body.mode,
        model=model,
    )
    return {**view(row, job), "blocked_paths": blocked}


@router.get("/tailorings")
async def list_tailorings(who: Reader, session: Session, page: Paging) -> list[dict[str, Any]]:
    rows = await tailoring.list_tailorings(session, who.sub, page)
    known = await _known(who, session, rows)
    return [view(row, job, known) for row, job in rows]


async def _known(who: Principal, session: Session, rows: list[tuple[Tailoring, JobSnapshot]]) -> set[str]:
    if who.is_human and "vitrin.facts:read" in who.scopes and any(row.needs_confirmation for row, _ in rows):
        return await tailoring.confirmed_skills(session, who.sub)
    return set()


@router.get("/tailorings/{tailoring_id}")
async def get_tailoring(tailoring_id: uuid.UUID, who: Reader, session: Session) -> dict[str, Any]:
    row, job = await tailoring.get_tailoring(session, who.sub, tailoring_id)
    return view(row, job, await _known(who, session, [(row, job)]))


@router.post("/tailorings/{tailoring_id}/confirm-skills")
async def confirm_skills(tailoring_id: uuid.UUID, body: SkillChoices, who: FactWriter, session: Session) -> dict[str, int]:
    """Save selected skills in the owner's facts. No résumé text is changed. Replays report zero new facts."""
    check_scope(who, "vitrin.resumes:read")
    check_scope(who, "vitrin.facts:read")
    return {"added": await tailoring.confirm_skills(session, who.sub, tailoring_id, body.skills)}


@router.get("/me/entitlements")
async def entitlements(who: Reader, session: Session) -> dict[str, Any]:
    plan = await quota.plan_for(who)
    return {
        "plan": plan.plan,
        "org_id": plan.org_id,
        "limits": {quota.UNIT: plan.limit},
        "usage": {quota.UNIT: await quota.used(session, who.sub, plan)},
    }


@router.post("/cover-letters", status_code=status.HTTP_201_CREATED, dependencies=[Depends(limited("ai"))])
async def create_cover_letter(
    body: CreateCoverLetterRequest, who: Letters, session: Session, model: Model
) -> dict[str, Any]:
    if body.text and who.agent:
        raise problem(403, "forbidden", "Only the person writes a letter themselves; an agent asks for a draft")
    letter = await tailoring.write_letter(
        session,
        who.sub,
        resume_id=body.resume_id,
        tailoring_id=body.tailoring_id,
        job=body.job,
        language=body.language,
        tone=body.tone,
        length=body.length,
        model=model,
        text=body.text,
    )
    return await _letter_detail(letter, who, session)


@router.get("/cover-letters")
async def list_cover_letters(who: Letters, session: Session, page: Paging) -> list[dict[str, Any]]:
    rows = await session.execute(
        page.of(
            select(CoverLetter, JobSnapshot)
            .join(JobSnapshot, JobSnapshot.id == CoverLetter.job_snapshot_id)
            .where(CoverLetter.owner_id == who.sub)
            .order_by(CoverLetter.created_at.desc(), CoverLetter.id)
        )
    )
    readable = who.is_human and "vitrin.facts:read" in who.scopes
    return [
        {
            **letter_view(letter),
            "job_title": job.title,
            "company": job.company,
            "fact_refs": letter.fact_refs if readable else [],
        }
        for letter, job in rows
    ]


@router.post("/cover-letters/search")
async def find_letters(
    who: Annotated[Principal, Depends(require_person("vitrin.letters:write", human_only=True))],
    session: Session,
    body: HistoryQuery,
) -> HistoryResult:
    """Search the signed-in person's letters and return positions in their ordered list."""
    return await find_history(session, who.sub, body, "letters")


async def _own_letter(session: Session, owner_id: str, letter_id: uuid.UUID) -> CoverLetter:
    letter = await session.scalar(
        select(CoverLetter).where(CoverLetter.id == letter_id, CoverLetter.owner_id == owner_id)
    )
    if letter is None:
        raise NotFoundException("Cover letter", str(letter_id))
    return letter


@router.get("/cover-letters/{letter_id}")
async def get_cover_letter(letter_id: uuid.UUID, who: Letters, session: Session) -> dict[str, Any]:
    return await _letter_detail(await _own_letter(session, who.sub, letter_id), who, session)


async def _letter_detail(letter: CoverLetter, who: Principal, session: Session) -> dict[str, Any]:
    readable = who.is_human and "vitrin.facts:read" in who.scopes
    refs = letter.fact_refs if readable else []
    evidence = await facts.evidence(session, who.sub, set(refs))
    return {**letter_view(letter), "fact_refs": refs, "evidence": [evidence[r] for r in refs if r in evidence]}


@router.put("/cover-letters/{letter_id}")
async def edit_cover_letter(letter_id: uuid.UUID, body: LetterText, who: Writer, session: Session) -> dict[str, Any]:
    letter = await _own_letter(session, who.sub, letter_id)
    if body.content.strip() != letter.content:
        letter.fact_refs = []  # the old draft's sources may no longer apply
    letter.content = body.content.strip()
    await session.flush()
    return await _letter_detail(letter, who, session)


@router.get("/cover-letters/{letter_id}/file")
async def letter_file(letter_id: uuid.UUID, who: Letters, session: Session) -> Response:
    """The letter as a PDF, in the design of its résumé."""
    letter = await _own_letter(session, who.sub, letter_id)
    _, version = await ResumeService(session).current(who.sub, letter.resume_id)
    job = await session.get(JobSnapshot, letter.job_snapshot_id) if letter.job_snapshot_id else None
    text, title, language, content = letter.content, (job.title if job else "") or "", letter.language, version.content
    await session.commit()  # no connection waits on the renderer
    data = await exports.letter_pdf(content, text, title, language)
    return Response(data, media_type="application/pdf", headers={"Content-Disposition": 'attachment; filename="letter.pdf"'})


@router.delete("/cover-letters/{letter_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_cover_letter(letter_id: uuid.UUID, who: Writer, session: Session) -> None:
    await session.delete(await _own_letter(session, who.sub, letter_id))
