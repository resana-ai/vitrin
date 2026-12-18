"""Tailoring a résumé to a job, and cover letters.

A variant holds the person's own content, reordered. The balanced mode also suggests new wording for some
highlights, each checked by the Fact Lock against the very sentence it came from. A suggestion changes
nothing until the person accepts it.
"""

import hashlib
import uuid
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any, Literal

from py_common.errors import NotFoundException, ValidationException, problem
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession
from vitrin_ai.lexicon import find_terms, fold, mentions
from vitrin_ai.llm import ChatModel, FactLockFailed
from vitrin_ai.pipeline.cover_letter import CoverLetterGenerator
from vitrin_ai.pipeline.job_matcher import JobMatcher
from vitrin_ai.pipeline.rewriter import BulletRewriter
from vitrin_ai.pipeline.tailor import TailorPipeline, text_of

from vitrin_api import limits, urls
from vitrin_api.core_auth import Principal
from vitrin_api.models import CoverLetter, Fact, JobSnapshot, Resume, ResumeVersion, Suggestion, Tailoring
from vitrin_api.paging import Window
from vitrin_api.services import facts, partners, quota
from vitrin_api.services.resume_service import ResumeService
from vitrin_api.text import localized

MAX_REWRITES = 5
type Mode = Literal["conservative", "balanced"]
type Language = Literal["fa", "en"]
type Tell = Callable[..., Awaitable[None]]  # what is being done, and how much of it: (step, done, total)


async def _quiet(step: str, done: int = 0, total: int = 0) -> None:
    """Nobody watches."""


class Job(BaseModel):
    """The posting: its text, which the person pastes, or its id in Jaryan."""

    model_config = ConfigDict(extra="forbid")

    text: str | None = Field(default=None, max_length=15_000)
    url: str | None = Field(default=None, max_length=2000)
    jaryan_job_id: str | None = Field(default=None, max_length=100)
    title: str | None = Field(default=None, max_length=255)
    company: str | None = Field(default=None, max_length=255)

    async def resolve(self) -> "Posting":
        given = [v for v in (self.text, self.url, self.jaryan_job_id) if v]
        if len(given) != 1:
            raise ValidationException("Give the job as text")
        if self.url:
            raise problem(422, "job-fetch-blocked", "Vitrin cannot open job links yet. Paste the job's text instead.")
        if self.jaryan_job_id:
            found = await partners.job(self.jaryan_job_id)
            if len(found["text"]) < 30:
                raise problem(422, "job-fetch-blocked", "Jaryan has no text for this job. Paste it instead.")
            return Posting(
                text=found["text"],
                title=self.title or found["title"],
                company=self.company or found["company"],
                source="jaryan",
                ref=found["id"],
            )
        text = (self.text or "").strip()
        if len(text) < 30:
            raise ValidationException("The job text is too short")
        return Posting(text=text, title=self.title, company=self.company)


@dataclass(frozen=True)
class Posting:
    text: str
    title: str | None = None
    company: str | None = None
    source: str = "text"
    ref: str | None = None


def own_grounds(known: list[dict[str, Any]], content: dict[str, Any]) -> list[dict[str, Any]]:
    """Confirmed facts and what the person wrote in the résumé itself."""
    return [*known, {"type": "resume", "value": text_of({k: v for k, v in content.items() if k != "basics"})}]


async def make_job(
    session: AsyncSession, owner_id: str, posting: Posting, content: dict[str, Any], model: ChatModel | None
) -> JobSnapshot:
    skills = [name for s in content.get("skills") or [] for name in _names(s)]
    matcher = JobMatcher()
    requirements = (
        await matcher.extract(posting.text, model, skills)
        if model
        else matcher.extract_requirements(posting.text, skills)
    )
    snapshot = JobSnapshot(
        id=uuid.uuid4(),
        owner_id=owner_id,
        source=posting.source,
        source_ref=posting.ref,
        title=posting.title,
        company=posting.company,
        text_hash=hashlib.sha256(posting.text.encode()).hexdigest(),
        raw_text=posting.text,
        requirements=requirements,
    )
    session.add(snapshot)
    return snapshot


def _names(skill: Any) -> list[str]:
    name = skill.get("name") if isinstance(skill, dict) else skill
    return [str(v) for v in name.values() if v] if isinstance(name, dict) else [str(name)] if name else []


def _text_pointer(highlight: Any, text: str) -> str:
    """Where in a highlight ``text`` stands, as the end of a JSON pointer."""
    if not isinstance(highlight, dict):
        return ""
    said = highlight.get("text")
    if not isinstance(said, dict):
        return "/text"
    return "/text/" + next((lang for lang in said if localized(said, lang) == text), str(next(iter(said))))


async def _rephrase(
    content: dict[str, Any], coverage: dict[str, list[str]], language: str, model: ChatModel, tell: Tell
) -> tuple[list[dict[str, Any]], list[str]]:
    """Suggests wording for up to five highlights that answer the job. ``content`` itself is not touched."""
    changes: list[dict[str, Any]] = []
    blocked: list[str] = []
    rewriter = BulletRewriter()
    asked = 0
    for i, job in enumerate(content.get("experience") or []):
        for j, highlight in enumerate(job.get("highlights") or []):
            text = localized(highlight.get("text") if isinstance(highlight, dict) else highlight, language)
            if len(changes) + len(blocked) >= MAX_REWRITES:
                return changes, blocked
            if not text or not any(mentions(text, name) for name in coverage["have"]):
                continue
            path = f"/experience/{i}/highlights/{j}"
            await tell("wording", asked, MAX_REWRITES)
            asked += 1
            try:
                # only this sentence: a skill used in another job must not move into this one
                result = await rewriter.rewrite(text, [], model)
            except FactLockFailed:
                blocked.append(path)
                continue
            if result.needs_user_clarification or result.rewritten_text == text:
                continue
            changes.append(
                {
                    "path": path + _text_pointer(highlight, text),
                    "change": "suggested",
                    "before": text,
                    "after": result.rewritten_text,
                }
            )
    return changes, blocked


async def tailor(
    session: AsyncSession,
    principal: Principal,
    *,
    resume_id: uuid.UUID,
    job: Job,
    language: Language,
    mode: Mode,
    model: ChatModel,
    id_: uuid.UUID | None = None,
    tell: Tell = _quiet,
    before_commit: Callable[[list[str]], Awaitable[None]] | None = None,
) -> tuple[Tailoring, JobSnapshot, list[str]]:
    owner_id = principal.sub
    master, version = await ResumeService(session).current(owner_id, resume_id)
    known = await facts.confirmed(session, owner_id)
    await session.commit()  # no connection waits on Core or a model
    plan = await quota.plan_for(principal)
    if plan.org_id:
        await limits.take("ai-org", plan.org_id)
    await quota.check(session, owner_id, plan)
    await session.commit()

    await tell("requirements")
    posting = await job.resolve()
    pipeline = TailorPipeline()
    snapshot = await make_job(session, owner_id, posting, version.content, model if mode == "balanced" else None)
    coverage = pipeline.compute_coverage(snapshot.requirements, own_grounds(known, version.content))
    content, changes = pipeline.tailor(version.content, coverage)
    blocked: list[str] = []
    if mode == "balanced":
        rephrased, blocked = await _rephrase(content, coverage, language, model, tell)
        changes += rephrased

    await quota.check(session, owner_id, plan, lock=True)
    await session.flush()
    variant, _ = await ResumeService(session).create_resume(
        owner_id,
        (f"{master.title} - {posting.title}" if posting.title else master.title)[:255],
        template_id=master.template_id,
        languages=master.languages,
        content=content,
        source="tailoring",
        kind="variant",
        parent_id=master.id,
        target_job={
            "job_snapshot_id": str(snapshot.id),
            "title": posting.title,
            "company": posting.company,
            "base_version_id": str(version.id),
        },
        created_by="mcp" if principal.agent else "user",
    )
    await facts.carry_claims(session, owner_id, master.id, variant.id, content)
    for change in changes:
        if change["change"] == "suggested":
            suggestion = Suggestion(
                id=uuid.uuid4(),
                owner_id=owner_id,
                resume_id=variant.id,
                path=change["path"],
                before=change["before"],
                after=change["after"],
                status="pending",
                fact_refs=[],
            )
            session.add(suggestion)
            change["suggestion_id"] = str(suggestion.id)
    tailoring = Tailoring(
        id=id_ or uuid.uuid4(),
        owner_id=owner_id,
        org_id=plan.org_id,
        job_snapshot_id=snapshot.id,
        master_id=master.id,
        variant_id=variant.id,
        mode=mode,
        language=language,
        coverage=coverage,
        needs_confirmation=coverage["maybe"],
        changes=changes,
    )
    session.add(tailoring)
    if before_commit is not None:
        await before_commit(blocked)
    await session.commit()
    await quota.report(plan, tailoring.id)
    return tailoring, snapshot, blocked


def confirm_url(tailoring: Tailoring) -> str:
    return urls.web(f"/tailor/{tailoring.id}")


def offered_skills(row: Tailoring, job: JobSnapshot) -> list[str]:
    """Leave years and qualifications for manual review, never create skills from them."""
    named = {r["name"] for r in job.requirements if r.get("category") == "skill"}
    return [name for name in row.needs_confirmation if name in named and name in row.coverage["maybe"]]


async def confirmed_skills(session: AsyncSession, owner_id: str) -> set[str]:
    """Match localized names as well as canonical spellings, independent of the model context limit."""
    labels = await session.scalars(
        select(Fact.payload["name"]).where(
            Fact.owner_id == owner_id, Fact.type == "skill", Fact.status == "confirmed"
        )
    )
    names = {text_of(label) for label in labels if label}
    aliases = find_terms("\n".join(names))
    return {fold(name) for name in names | set(aliases)}


async def confirm_skills(session: AsyncSession, owner_id: str, tailoring_id: uuid.UUID, skills: list[str]) -> int:
    """Confirm the chosen subset once, including concurrent submissions from different matches."""
    row, job = await get_tailoring(session, owner_id, tailoring_id)
    selected = {fold(name) for name in skills}
    if len(selected) != len(skills) or not set(skills) <= set(offered_skills(row, job)):
        raise ValidationException("Select only skills offered by this match")
    await session.execute(
        text("SELECT pg_advisory_xact_lock(hashtextextended(:key, 0))"), {"key": f"match-skills:{owner_id}"}
    )
    await ResumeService(session).get_resume(owner_id, row.variant_id, lock=True)
    known = await confirmed_skills(session, owner_id)
    fresh = [name for name in skills if fold(name) not in known]
    for name in fresh:
        session.add(
            Fact(
                owner_id=owner_id, type="skill", payload={"name": name}, status="confirmed",
                provenance="user_answer", confirmed_at=datetime.now(UTC),
            )
        )
    await session.flush()
    return len(fresh)


async def get_tailoring(session: AsyncSession, owner_id: str, tailoring_id: uuid.UUID) -> tuple[Tailoring, JobSnapshot]:
    row = (
        await session.execute(
            select(Tailoring, JobSnapshot)
            .join(JobSnapshot, JobSnapshot.id == Tailoring.job_snapshot_id)
            .where(Tailoring.id == tailoring_id, Tailoring.owner_id == owner_id)
        )
    ).first()
    if row is None:
        raise NotFoundException("Tailoring", str(tailoring_id))
    return row[0], row[1]


async def list_tailorings(
    session: AsyncSession, owner_id: str, page: Window
) -> list[tuple[Tailoring, JobSnapshot]]:
    """Newest first; those whose variant is in the trash are left out."""
    rows = await session.execute(
        page.of(
            select(Tailoring, JobSnapshot)
            .join(JobSnapshot, JobSnapshot.id == Tailoring.job_snapshot_id)
            .join(Resume, Resume.id == Tailoring.variant_id)
            .where(Tailoring.owner_id == owner_id, Resume.deleted_at.is_(None))
            .order_by(Tailoring.created_at.desc())
        )
    )
    return [(row, job) for row, job in rows]


async def write_letter(
    session: AsyncSession,
    owner_id: str,
    *,
    resume_id: uuid.UUID | None,
    tailoring_id: uuid.UUID | None,
    job: Job | None,
    language: Language,
    tone: str,
    length: str,
    model: ChatModel,
    text: str | None = None,
    id_: uuid.UUID | None = None,
    tell: Tell = _quiet,
) -> CoverLetter:
    """With ``text`` the person wrote it themselves, and no model is asked."""
    if (tailoring_id is None) == (job is None):
        raise ValidationException("Give a tailoring or a job, not both")
    service, tailoring = ResumeService(session), None
    snapshot: JobSnapshot
    if tailoring_id is not None:
        tailoring, snapshot = await get_tailoring(session, owner_id, tailoring_id)
        resume_id = resume_id or tailoring.variant_id
    if resume_id is None:
        raise ValidationException("Give resume_id")
    resume: Resume
    version: ResumeVersion
    resume, version = await service.current(owner_id, resume_id)
    # A manual replacement consumes the stopped task under the caller's row lock.
    known: list[dict[str, Any]] = []
    if text is None:
        known = own_grounds(await facts.confirmed(session, owner_id), version.content)
        await session.commit()

    await tell("requirements")
    basics = version.content.get("basics") or {}
    name = localized(basics.get("full_name"), language).strip()
    if not name and text is None:
        raise ValidationException("Add your name to the résumé first")
    if job is not None:
        snapshot = await make_job(session, owner_id, await job.resolve(), version.content, model if text is None else None)
    refs: list[str] = []
    if text is None:
        await tell("write")
        result = await CoverLetterGenerator().generate(
            name,
            snapshot.title or "",
            snapshot.company or "",
            snapshot.requirements,
            TailorPipeline().compute_coverage(snapshot.requirements, known),
            known,
            model,
            tone=tone,
            length=length,
            language=language,
        )
        text, refs = result.content, result.fact_refs
    await session.flush()
    letter = CoverLetter(
        id=id_ or uuid.uuid4(),
        owner_id=owner_id,
        resume_id=resume.id,
        job_snapshot_id=snapshot.id,
        tailoring_id=tailoring.id if tailoring else None,
        language=language,
        tone=tone,
        length=length,
        content=text,
        fact_refs=refs,
    )
    session.add(letter)
    await session.flush()
    return letter
