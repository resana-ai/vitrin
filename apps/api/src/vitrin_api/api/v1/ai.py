"""/v1/ai: analysis, fact-locked rewriting, translation and drafting."""

import re
import uuid
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, status
from py_common.errors import NotFoundException, ValidationException, problem
from pydantic import BaseModel, Field
from sqlalchemy import or_, select
from vitrin_ai.pipeline.resume_builder import ResumeBuilderPipeline
from vitrin_ai.pipeline.rewriter import BulletRewriter
from vitrin_ai.pipeline.translator import BilingualTranslator
from vitrin_api.ai_model import DEFAULT_ROUTE, ROUTES, Model
from vitrin_api.core_auth import Principal, require_person
from vitrin_api.db import Session
from vitrin_api.limits import limited
from vitrin_api.models import GlossaryTerm, Suggestion
from vitrin_api.services import facts
from vitrin_api.services.analysis import analyze
from vitrin_api.services.resume_service import ResumeService, check_content
from vitrin_api.paging import Paging

router = APIRouter(prefix="/v1", tags=["AI"])

Reader = Annotated[Principal, Depends(require_person("vitrin.resumes:read"))]
Writer = Annotated[Principal, Depends(require_person("vitrin.resumes:write", human_only=True))]
Operator = Annotated[Principal, Depends(require_person("vitrin.ops:read", human_only=True))]
Language = Literal["fa", "en"]


class AnalyzeRequest(BaseModel):
    resume_id: uuid.UUID


class RewriteRequest(BaseModel):
    bullet_text: str = Field(min_length=3, max_length=2000)
    resume_id: uuid.UUID | None = None
    path: str | None = Field(default=None, max_length=255)


class ReviewedChange(BaseModel):
    resume_id: uuid.UUID
    version: int = Field(ge=1)
    after: str = Field(min_length=1, max_length=5000)


class DecisionRequest(BaseModel):
    decision: Literal["accepted", "edited", "rejected"]


class TranslateRequest(BaseModel):
    text: str = Field(min_length=1, max_length=5000)
    source_lang: Language = "fa"
    target_lang: Language = "en"


class ResumeBuildRequest(BaseModel):
    user_story: str = Field(min_length=20, max_length=20_000)
    resume_id: uuid.UUID | None = None
    language: Language = "fa"


@router.post("/ai/analyze", status_code=status.HTTP_201_CREATED)
async def analyze_resume(body: AnalyzeRequest, who: Reader, session: Session) -> dict[str, Any]:
    resume, version = await ResumeService(session).current(who.sub, body.resume_id)
    analysis = await analyze(session, who.sub, resume, version)
    return {
        "id": str(analysis.id),
        "resume_id": str(analysis.resume_id),
        "version_no": analysis.version_no,
        "score": analysis.score,
        "category_scores": analysis.category_scores,
        "findings": analysis.findings,
        "rubric_version": analysis.rubric_version,
    }


@router.post("/ai/rewrite", dependencies=[Depends(limited("ai"))])
async def rewrite_bullet(body: RewriteRequest, who: Writer, session: Session, model: Model) -> dict[str, Any]:
    if body.resume_id:
        await ResumeService(session).get_resume(who.sub, body.resume_id)
    known = await facts.confirmed(session, who.sub) if "vitrin.facts:read" in who.scopes else []
    await session.commit()
    result = await BulletRewriter().rewrite(body.bullet_text, known, model)
    suggestion = None
    # The editor displays "No better wording" for an unchanged answer.
    # A non-change must not enter the pending review queue via another client.
    if body.resume_id and not result.needs_user_clarification and result.rewritten_text != body.bullet_text:
        suggestion = Suggestion(
            id=uuid.uuid4(),
            owner_id=who.sub,
            resume_id=body.resume_id,
            path=body.path or "",
            before=body.bullet_text,
            after=result.rewritten_text,
            status="pending",
            fact_refs=result.fact_refs,
        )
        session.add(suggestion)
    evidence = await facts.evidence(session, who.sub, set(result.fact_refs))
    return {
        **result.model_dump(),
        "suggestion_id": str(suggestion.id) if suggestion else None,
        "evidence": [evidence[ref] for ref in result.fact_refs if ref in evidence],
    }


@router.get("/suggestions")
async def list_suggestions(resume_id: uuid.UUID, who: Reader, session: Session, page: Paging) -> list[dict[str, Any]]:
    """New wording that waits for the person, for one résumé."""
    rows = await session.scalars(
        page.of(
            select(Suggestion)
            .where(Suggestion.owner_id == who.sub, Suggestion.resume_id == resume_id, Suggestion.status == "pending")
            .order_by(Suggestion.created_at, Suggestion.path, Suggestion.id)
        )
    )
    pending = rows.all()
    readable = who.is_human and "vitrin.facts:read" in who.scopes
    refs = {ref for s in pending for ref in s.fact_refs} if readable else set()
    evidence = await facts.evidence(session, who.sub, refs)
    return [
        {
            "id": str(s.id), "path": s.path, "before": s.before, "after": s.after,
            "fact_refs": s.fact_refs if readable else [],
            "evidence": [evidence[ref] for ref in s.fact_refs if ref in evidence],
        }
        for s in pending
    ]


async def _review(session: Session, who: Principal, suggestion_id: uuid.UUID, decision: str) -> Suggestion:
    suggestion = await session.scalar(
        select(Suggestion).where(Suggestion.id == suggestion_id, Suggestion.owner_id == who.sub).with_for_update()
    )
    if suggestion is None:
        raise NotFoundException("Suggestion", str(suggestion_id))
    if suggestion.status not in ("pending", decision):
        raise problem(409, "suggestion-decided", "This suggestion has already been reviewed")
    return suggestion


@router.post("/suggestions/{suggestion_id}/apply")
async def apply_suggestion(suggestion_id: uuid.UUID, body: ReviewedChange, who: Writer, session: Session) -> dict[str, Any]:
    """Apply a reviewed highlight and record the decision in one transaction at the displayed résumé revision."""
    suggestion = await _review(session, who, suggestion_id, "apply")
    if body.resume_id != suggestion.resume_id:
        raise NotFoundException("Suggestion", str(suggestion_id))
    # The stored location and original wording are authoritative. A general
    # JSON pointer supplied when requesting a rewrite cannot edit unrelated fields.
    if not re.fullmatch(r"/(?:experience|projects)/[0-9]+/highlights/[0-9]+(?:/text(?:/(?:fa|en))?)?", suggestion.path):
        raise ValidationException("Choose a valid highlight")
    value = body.after.strip()
    if not value:
        raise ValidationException("Enter the sentence to apply")
    await facts.check_suggestions(session, who.sub, [suggestion])
    resume, _ = await ResumeService(session).patch_resume(
        who.sub, suggestion.resume_id, body.version,
        [
            {"op": "test", "path": suggestion.path, "value": suggestion.before},
            {"op": "replace", "path": suggestion.path, "value": value},
        ],
    )
    suggestion.status = "accepted" if value == suggestion.after.strip() else "edited"
    return {"id": str(suggestion.id), "status": suggestion.status, "version": resume.version}


@router.post("/suggestions/{suggestion_id}/decision")
async def decide(suggestion_id: uuid.UUID, body: DecisionRequest, who: Writer, session: Session) -> dict[str, Any]:
    """Record the person's choice without changing résumé text."""
    suggestion = await _review(session, who, suggestion_id, body.decision)
    if body.decision == "accepted":
        await facts.check_suggestions(session, who.sub, [suggestion])
    suggestion.status = body.decision
    return {"id": str(suggestion.id), "status": suggestion.status}


@router.post("/ai/translate", dependencies=[Depends(limited("ai"))])
async def translate_text(body: TranslateRequest, who: Writer, session: Session, model: Model) -> dict[str, Any]:
    if body.source_lang == body.target_lang:
        raise ValidationException("Choose two different languages")
    terms = await session.scalars(
        select(GlossaryTerm)
        .where(or_(GlossaryTerm.is_system, GlossaryTerm.owner_id == who.sub))
        .order_by(GlossaryTerm.is_system.desc(), GlossaryTerm.created_at)  # the person's own come last and win
        .limit(1000)
    )
    glossary = [{"fa": t.fa, "en": t.en} for t in terms]
    await session.commit()
    result = await BilingualTranslator().translate(body.text, body.source_lang, body.target_lang, model, glossary)
    return result.model_dump()


@router.post("/ai/resume-build", dependencies=[Depends(limited("ai"))])
async def resume_build(body: ResumeBuildRequest, who: Writer, session: Session, model: Model) -> dict[str, Any]:
    """A draft from the person's own story. Nothing is saved: they read it and save what is right."""
    profile = None
    if body.resume_id:
        _, version = await ResumeService(session).current(who.sub, body.resume_id)
        profile = version.content
    await session.commit()
    result = await ResumeBuilderPipeline().build_from_story(body.user_story, model, profile, body.language)
    return {
        "resume_id": str(body.resume_id) if body.resume_id else None,
        "source": result.source,
        "content": check_content(result.data),
        "removed": result.removed,
    }


@router.get("/ai/config")
async def get_config(who: Operator) -> dict[str, Any]:
    """Which of Core's routes Vitrin asks for. Core decides the models behind them."""
    return {"product": "vitrin", "gateway": "resana-core", "default_route": DEFAULT_ROUTE, "aliases": ROUTES}
