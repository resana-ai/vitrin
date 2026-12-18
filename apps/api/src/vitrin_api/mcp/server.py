"""Vitrin's MCP tools at /mcp/: Streamable HTTP, stateless, JSON answers.

A tool does what its REST route does. The tools here use the same services; those of ``actions.py`` and ``tools.py``
call the routes themselves. What reaches other people passes the autonomy policy first, and new words in a résumé wait
for the person's yes in every case.
"""

import base64
import os
import uuid
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated, Any, Literal

from mcp.server.mcpserver import Context, MCPServer
from mcp.server.mcpserver.exceptions import ToolError
from mcp.server.transport_security import TransportSecuritySettings
from py_common.errors import APIException
from pydantic import Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.applications import Starlette
from vitrin_ai.llm import AIUnavailable, FactLockFailed
from vitrin_ai.pipeline.job_matcher import JobMatcher
from vitrin_ai.pipeline.tailor import TailorPipeline
from vitrin_api import limits, urls
from vitrin_api.ai_model import get_model
from vitrin_api.core_auth import Principal
from vitrin_api.core_client import CoreError
from vitrin_api.db import database
from vitrin_api.mcp import actions, tools
from vitrin_api.mcp.once import OnceServer
from vitrin_api.mcp_auth import caller, may, outward_gate, sent
from vitrin_api.models import AiJob, Analysis, CoverLetter, Resume
from vitrin_api.services import base, exports, facts, jobs, next_steps, pages, shares, tailoring
from vitrin_api.services.analysis import analyze
from vitrin_api.services.resume_service import ResumeService

Language = Literal["fa", "en"]


@asynccontextmanager
async def work() -> AsyncIterator[AsyncSession]:
    """One transaction, with every refusal told to the agent as a tool error."""
    try:
        async with database().session_factory() as session:
            yield session
            await session.commit()
    except APIException as exc:
        raise ToolError(f"{exc.code.lower().replace('_', '-')}: {exc.detail or exc.title}") from exc
    except AIUnavailable as exc:
        raise ToolError("ai-unavailable: the AI service is unavailable right now") from exc
    except FactLockFailed as exc:
        raise ToolError(
            "fact-lock-failed: the text would have said things the person never confirmed"
        ) from exc
    except CoreError as exc:
        raise ToolError(f"unavailable: {exc.detail}") from exc


def _cursor(value: str | None) -> int:
    if not value:
        return 0
    try:
        offset = base64.b64decode(value, altchars=b"-_", validate=True)
    except ValueError as exc:
        raise ToolError("validation-failed: unknown cursor") from exc
    if not offset.isdigit() or len(offset) > 9:
        raise ToolError("validation-failed: unknown cursor")
    return int(offset)


async def list_resumes(
    ctx: Context,
    kind: Literal["master", "variant"] | None = None,
    query: Annotated[str | None, Field(max_length=200)] = None,
    language: Literal["fa", "en"] | None = None,
    sort: Literal["updated", "created", "title"] = "updated",
    limit: Annotated[int, Field(ge=1, le=50)] = 20,
    cursor: str | None = None,
    deleted: bool = False,
) -> dict[str, Any]:
    """The person's résumés: masters and the variants tailored to jobs. ``deleted`` lists the trash instead.

    ``query`` finds words of the title, the job and the company. ``total`` counts all that fit, not only this page.
    """
    who = await caller(ctx, "vitrin.resumes:read")
    offset = _cursor(cursor)
    async with work() as session:
        service = ResumeService(session)
        rows = await service.list_resumes(
            who.sub,
            kind=kind,
            query=query,
            language=language,
            sort=sort,
            limit=limit + 1,
            offset=offset,
            deleted=deleted,
        )
        total = await service.count_resumes(
            who.sub, kind=kind, query=query, language=language, deleted=deleted
        )
        scores = {
            row.resume_id: row.score
            for row in await session.scalars(
                select(Analysis)
                .where(Analysis.owner_id == who.sub, Analysis.resume_id.in_([r.id for r in rows]))
                .order_by(Analysis.created_at)
            )
        }
    more = len(rows) > limit
    return {
        "items": [_item(r, scores.get(r.id)) for r in rows[:limit]],
        "total": total,
        "next_cursor": base64.urlsafe_b64encode(str(offset + limit).encode()).decode()
        if more
        else None,
    } | ({"more": "There are more: call again with cursor set to next_cursor"} if more else {})


async def search_records(
    ctx: Context,
    q: Annotated[str, Field(min_length=2, max_length=80)],
    limit: Annotated[int, Field(ge=1, le=20)] = 6,
    cursor: Annotated[str | None, Field(max_length=40)] = None,
) -> dict[str, Any]:
    """Search the person's résumés by the words of the title, the job and the company, with the page of each.

    Pass next_cursor as cursor with the same query to continue. Total counts every match.
    Nothing written inside a résumé is searched or shown.
    """
    who = await caller(ctx)
    if not may(who, "vitrin.resumes:read") or not any(c.isalnum() for c in q):
        return {"total": 0, "items": []}
    offset = _cursor(cursor)
    async with work() as session:
        service = ResumeService(session)
        rows = await service.list_resumes(who.sub, query=q, limit=limit, offset=offset)
        total = await service.count_resumes(who.sub, query=q)
    end = offset + len(rows)
    more = (
        {"next_cursor": base64.urlsafe_b64encode(str(end).encode()).decode()}
        if rows and end < total
        else {}
    )
    return {"total": total, "items": [_record(row) for row in rows], **more}


def _record(resume: Resume) -> dict[str, Any]:
    job = resume.target_job or {}
    return {
        "id": str(resume.id),
        "kind": "resume",
        "title": resume.title,
        "note": " / ".join(str(job[key]) for key in ("title", "company") if job.get(key)),
        "url": urls.web(f"/resumes/{resume.id}"),
    }


def _item(resume: Resume, score: int | None) -> dict[str, Any]:
    return {
        "resume_id": str(resume.id),
        "title": resume.title,
        "kind": resume.kind,
        "languages": resume.languages,
        "parent_id": str(resume.parent_id) if resume.parent_id else None,
        "target_job": resume.target_job,
        "updated_at": resume.updated_at.isoformat(),
        "last_score": score,
    }


async def analyze_resume(
    ctx: Context,
    resume_id: uuid.UUID,
    target_job: tailoring.Job | None = None,
    all_findings: bool = False,
) -> dict[str, Any]:
    """Checks a résumé by rules: contacts, dates, structure and highlights. With a job, also what it covers.

    The five main findings are shown; findings_total says how many there are, and all_findings shows them all.
    """
    who = await caller(ctx, "vitrin.resumes:read")
    async with work() as session:
        posting = (
            (await target_job.resolve()).text if target_job else None
        )  # before the first query
        resume, version = await ResumeService(session).current(who.sub, resume_id)
        analysis = await analyze(session, who.sub, resume, version)
        coverage = None
        if posting:
            known = tailoring.own_grounds(await facts.confirmed(session, who.sub), version.content)
            coverage = TailorPipeline().compute_coverage(
                JobMatcher().extract_requirements(posting), known
            )
        return {
            "analysis_id": str(analysis.id),
            "score": analysis.score,
            "category_scores": analysis.category_scores,
            "top_findings": analysis.findings if all_findings else analysis.findings[:5],
            "findings_total": len(analysis.findings),
            "rubric_version": analysis.rubric_version,
            "coverage": coverage,
        }


async def suggest_next_steps(
    ctx: Context, resume_id: uuid.UUID | None = None, more: bool = False
) -> dict[str, Any]:
    """What the person could do next, worked out by rules from their own records, with the evidence for each step.

    The four most useful are shown; total says how many there are, and more=true shows them all.
    """
    who = await caller(ctx, "vitrin.resumes:read")
    async with work() as session:
        steps = await next_steps.next_steps(session, who.sub, resume_id)
        return {"steps": steps if more else steps[: next_steps.MOST], "total": len(steps)}


async def compare_with_base(ctx: Context, resume_id: uuid.UUID) -> dict[str, Any]:
    """For a copy made for a job: what changed since in the résumé it came from. Taking changes over is the person's."""
    who = await caller(ctx, "vitrin.resumes:read")
    async with work() as session:
        found = await base.compare(session, who.sub, resume_id)
        return {"base": found["base"], "offers": found["offers"]}


_WHY = {
    "ai-unavailable": "the AI service is unavailable right now",
    "fact-lock-failed": "the text would have said things the person never confirmed",
}
_AGAIN = (
    "It is still being written. Call the same tool again now with exactly the same values: that waits for this one "
    "and starts nothing new. Do not tell the person that it is ready before that."
)


async def _written(who: Principal, kind: str, given: dict[str, Any]) -> AiJob:
    """What the person gave is saved before the model is asked, so nothing is lost when it is slow or down."""
    return await jobs.for_agent(
        database().session_factory,
        who.sub,
        kind,
        given,
        get_model(),
        org_id=who.org_id if kind == "tailor" else None,
    )


def _not_yet(job: AiJob) -> dict[str, Any]:
    where = {"work_id": str(job.id), "page": urls.web(f"/working/{job.id}")}
    if job.status in jobs.OPEN:
        return {"status": "working", **where, "next": _AGAIN}
    code = (job.error or job.status).lower().replace("_", "-")
    return {
        "status": "not_written",
        **where,
        "why": f"{code}: {_WHY.get(code, 'it was not written, and nothing was changed')}",
        "next": "What the person gave is saved. Tell them it is not written yet and give them the page, where they can "
        "start it again; the same tool with exactly the same values, or restart_running_work, does that too.",
    }


async def tailor_resume(
    ctx: Context,
    resume_id: uuid.UUID,
    job: tailoring.Job,
    language: Language = "en",
    mode: Literal["conservative", "balanced"] = "conservative",
) -> dict[str, Any]:
    """Makes a variant for a job from the person's own content. Give the job's text or its id in Jaryan.

    What the person may have but never confirmed is listed in needs_confirmation; only they can confirm it,
    at confirm_url. When status is "working", call it again with the same values.
    """
    who = await caller(ctx, "vitrin.resumes:write")
    async with work() as session:
        await limits.take("ai", who.sub)
        await job.resolve()  # what is wrong with the posting is said at once
        await ResumeService(session).current(who.sub, resume_id)
    given = {
        "master_id": str(resume_id),
        "job_text": job.text,
        "jaryan_job_id": job.jaryan_job_id,
        "job_title": job.title,
        "company": job.company,
        "language": language,
        "mode": mode,
    }
    done = await _written(who, "tailor", {k: v for k, v in given.items() if v is not None})
    if done.status != "done":
        return _not_yet(done)
    async with work() as session:
        row, _ = await tailoring.get_tailoring(session, who.sub, done.id)
        return {
            "variant_id": str(row.variant_id),
            "tailoring_id": str(row.id),
            "coverage": row.coverage,
            "changes_summary": [{"path": c["path"], "change": c["change"]} for c in row.changes],
            "blocked_paths": (done.result or {}).get("blocked_paths", []),
            "needs_confirmation": row.needs_confirmation,
            "confirm_url": tailoring.confirm_url(row) if row.needs_confirmation else None,
            "status": "needs_user_input" if row.needs_confirmation else "ready",
        }


async def create_cover_letter(
    ctx: Context,
    resume_id: uuid.UUID,
    job: tailoring.Job | None = None,
    tailoring_id: uuid.UUID | None = None,
    language: Language = "en",
    tone: Literal["formal", "friendly"] = "formal",
    length: Literal["short", "standard"] = "standard",
) -> dict[str, Any]:
    """Writes a cover letter from confirmed facts, for a job's text or an earlier tailoring. Nothing is sent.

    When status is "working", call it again with the same values.
    """
    who = await caller(ctx, "vitrin.letters:write")
    async with work() as session:
        await limits.take("ai", who.sub)
        if job:
            await job.resolve()
        await ResumeService(session).current(who.sub, resume_id)
    given = {
        "resume_id": str(resume_id),
        "tailoring_id": str(tailoring_id) if tailoring_id else None,
        "job": job.model_dump(mode="json", exclude_none=True) if job else None,
        "language": language,
        "tone": tone,
        "length": length,
    }
    done = await _written(who, "letter", {k: v for k, v in given.items() if v is not None})
    if done.status != "done":
        return _not_yet(done)
    async with work() as session:
        letter = await session.get_one(CoverLetter, done.id)
        waiting: list[str] = []
        confirm_url = None
        if letter.tailoring_id:
            row, _ = await tailoring.get_tailoring(session, who.sub, letter.tailoring_id)
            waiting = list(row.needs_confirmation)
            confirm_url = tailoring.confirm_url(row) if waiting else None
        return {
            "cover_letter_id": str(letter.id),
            "body": letter.content,
            "fact_refs_count": len(letter.fact_refs),
            "needs_confirmation": waiting,
            "confirm_url": confirm_url,
        }


async def export_resume(
    ctx: Context,
    resume_id: uuid.UUID | None = None,
    version_id: uuid.UUID | None = None,
    format: Literal["pdf", "docx", "txt", "md", "json", "vitrin", "tex", "png", "zip"] = "pdf",
    language: Language = "fa",
    paper_size: Literal["A4", "Letter"] | None = None,
) -> dict[str, Any]:
    """Makes a file of a résumé or of one version. The link lasts 15 minutes."""
    who = await caller(ctx, "vitrin.exports:write")
    async with work() as session:
        await limits.take("files", who.sub)
        resume, version = await ResumeService(session).resolve(who.sub, resume_id, version_id)
        export = await exports.create_export(
            session, who.sub, resume, version, format_=format, language=language, paper=paper_size
        )
        url, expires = await exports.signed_url(export)
        return {
            "export_id": str(export.id),
            "url": url,
            "round_trip_score": export.round_trip_score,
            "expires_at": expires.isoformat() if expires else None,
        }


async def publish_page(
    ctx: Context,
    page_id: uuid.UUID,
    visibility: Literal["public", "unlisted"] = "unlisted",
    indexable: bool = False,
    version_id: uuid.UUID | None = None,
) -> dict[str, Any]:
    """Puts the person's page online. An agent needs the person's approval unless their policy allows it.

    Name the ``version_id`` you showed the person: then a later change of the résumé is not published.
    """
    who = await caller(ctx, "vitrin.pages:write")
    async with work() as session:
        page = await pages.require_page(session, who.sub, page_id)
        version = await pages.prepare_publish(session, page)
        if version_id is not None and version_id != version.id:
            raise ToolError(
                "version-conflict: the résumé changed meanwhile; read it again and ask again"
            )
        username = page.username
    if pending := await outward_gate(
        who,
        tool="vitrin.publish_page",
        summary=f"Publish {urls.page(username)} ({visibility})",
        arguments=sent(ctx),
    ):
        return pending
    async with work() as session:
        page = await pages.require_page(session, who.sub, page_id)
        current = await pages.prepare_publish(session, page)
        if current.id != version.id:
            raise ToolError("version-conflict: the résumé changed meanwhile; ask again")
        pages.publish(session, page, current, visibility, indexable)
        return {
            "url": urls.page(page.username),
            "status": page.status,
            "published_at": page.published_at.isoformat() if page.published_at else None,
        }


async def create_share_link(
    ctx: Context,
    resume_id: uuid.UUID | None = None,
    version_id: uuid.UUID | None = None,
    expires_in_days: Literal[1, 7, 30] = 7,
    allow_download: bool = False,
    purpose: Annotated[str | None, Field(max_length=100)] = None,
    show_contacts: Annotated[
        bool | None, Field(description="Hidden unless explicitly enabled, independent of downloads")
    ] = None,
    allow_comments: bool = False,
    card: Annotated[
        bool, Field(description="Whether messengers show the name in a preview")
    ] = False,
    slug: Annotated[
        str | None,
        Field(
            max_length=40, description="An address of the person's own; it always gets a password"
        ),
    ] = None,
    with_password: Annotated[
        bool, Field(description="Vitrin makes the password and returns it once")
    ] = False,
    follow_changes: Annotated[
        bool, Field(description="Show later changes of the résumé too, not this version")
    ] = False,
) -> dict[str, Any]:
    """Makes a link that shows one résumé to whoever has it, until it expires or the person withdraws it.

    An agent needs the person's approval unless their policy allows it.
    """
    who = await caller(ctx, "vitrin.shares:write")
    async with work() as session:
        resume, version = await ResumeService(session).resolve(who.sub, resume_id, version_id)
    if follow_changes and version_id is not None:
        raise ToolError("validation-failed: a link to one version cannot follow later changes")
    locked = with_password or bool(slug)
    if pending := await outward_gate(
        who,
        tool="vitrin.create_share_link",
        summary=f"Share “{resume.title}” by link for {expires_in_days} days"
        + (f": {purpose}" if purpose else "")
        + "".join(
            f". {words}"
            for words, wanted in (
                ("It can be downloaded", allow_download),
                ("Contact details are shown", show_contacts is True),
                ("Readers can comment", allow_comments),
                ("Messengers show your name", card),
                (f"Its address ends with {slug}", bool(slug)),
                ("It has a password", locked),
                ("Later changes show too", follow_changes),
            )
            if wanted
        ),
        arguments=sent(ctx),
    ):
        return pending
    password = tools.new_password() if locked else None
    async with work() as session:
        link, token = await shares.create_link(
            session,
            who.sub,
            resume_id=resume.id if follow_changes else None,
            version_id=None if follow_changes else version.id,
            fixed=not follow_changes,
            days=expires_in_days,
            allow_download=allow_download,
            purpose=purpose,
            slug=slug,
            password=password,
            show_contacts=show_contacts,
            allow_comments=allow_comments,
            card=card,
        )
        return {
            "share_link_id": str(link.id),
            "url": shares.share_url(token),
            "expires_at": link.expires_at.isoformat(),
            **({"password": password} if password else {}),
        }


TOOLS = (
    (list_resumes, "List résumés"),
    (search_records, "Search résumés"),
    (analyze_resume, "Analyze a résumé"),
    (suggest_next_steps, "Suggest next steps"),
    (compare_with_base, "Compare a copy with its base résumé"),
    (tailor_resume, "Tailor a résumé to a job"),
    (create_cover_letter, "Write a cover letter"),
    (export_resume, "Export a résumé"),
    (publish_page, "Publish the public page"),
    (create_share_link, "Share a résumé by link"),
)


def create_mcp() -> tuple[MCPServer, Starlette]:
    # Existing installations may explicitly keep only the original handlers during a rollback.
    # Unknown settings fail closed. A hidden handler must never remain callable.
    extended = os.environ.get("VITRIN_EXTENDED_MCP", "true").lower() in {"1", "true"}
    editing = (
        "Before edit_resume read the résumé. Show each exact fact for an individual decision. "
        "Use open_vitrin_page for uploads, deletion, bulk confirmation or applying an import. "
        if extended
        else "Use the Vitrin pages to edit a résumé and confirm facts. "
    )
    server = OnceServer(
        "vitrin",
        version="1.0.0",
        instructions=(
            "Vitrin keeps a person's résumés. Texts contain only what the person confirmed; ask them, never invent. "
            f"{editing}A tool that answers pending_approval has done nothing "
            "yet: tell the person what waits and stop."
        ),
    )
    for function, title in TOOLS:
        kind = actions.BY_HAND[function.__name__][0]
        server.tool(
            title=title,
            annotations=actions.HINTS[kind],
            meta=actions.private(kind, actions.MANUAL_SCOPES[function.__name__]),
        )(function)
    if extended:
        tools.register(server)
        actions.register(server)
    hosts = [
        h.strip()
        for h in os.environ.get("MCP_ALLOWED_HOSTS", "localhost:*,127.0.0.1:*").split(",")
        if h.strip()
    ]
    app = server.streamable_http_app(
        streamable_http_path="/",
        stateless_http=True,
        json_response=True,
        transport_security=TransportSecuritySettings(allowed_hosts=hosts),
    )
    return server, app
