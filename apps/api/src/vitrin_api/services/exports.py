"""PDF, Word and text files of a résumé. The file is made, read back, scored and kept in Core Files."""

import asyncio
import io
import re
import uuid
import zipfile
from datetime import UTC, datetime, timedelta
from typing import Any, Literal

import docx
import httpx
import structlog
from py_common.errors import APIException, NotFoundException, problem
from pypdf import PdfReader
from pypdf.errors import PyPdfError
from sqlalchemy import String, cast, func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from vitrin_api.core_client import CoreError, core_id, get_core_client
from vitrin_api.models import CoverLetter, Export, JobSnapshot, Resume, ResumeVersion, Tailoring
from vitrin_api.render import document, formats
from vitrin_api.render.design import Design, without_hidden
from vitrin_api.render.docx_renderer import DOCXRenderer
from vitrin_api.render.fidelity_checker import FidelityScorer
from vitrin_api.services import photos, preview
from vitrin_api.services.facts import check_claims
from vitrin_api.services.outbox import publish

log = structlog.get_logger()

type Format = Literal["pdf", "docx", "txt", "md", "json", "vitrin", "tex", "png", "zip"]
type Paper = Literal["A4", "Letter"]
URL_SECONDS = 900
PASSED = 0.9
# Core accepts UTF-8 plain text, not the Markdown and TeX media types.
# Preserve the source extension for the owner's editor.
_WRITTEN = {
    "txt": ("txt", "text/plain"),
    "md": ("md", "text/plain"),
    "json": ("json", "application/json"),
    "vitrin": ("vitrin.json", "application/json"),
    "tex": ("tex", "text/plain"),
}
DOCX_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"


def _pdf_text(data: bytes) -> str:
    return "\n".join(page.extract_text() for page in PdfReader(io.BytesIO(data)).pages)


def _docx_text(data: bytes) -> str:
    return "\n".join(p.text for p in docx.Document(io.BytesIO(data)).paragraphs)


def file_name(content: dict[str, Any], version_no: int, language: str) -> str:
    """Whose it is and which version, so that two files can be told apart where they arrive."""
    name = document.said((content.get("basics") or {}).get("full_name"), language)
    name = re.sub(r"[^\w\s\u200c-]", "", name).strip()[:50] or ("رزومه" if language == "fa" else "Resume")
    return f"{name} - نسخه {version_no}" if language == "fa" else f"{name} - version {version_no}"


async def letter_for(session: AsyncSession, owner_id: str, resume_id: uuid.UUID, language: str) -> tuple[str, str] | None:
    """``(text, job title)`` of the newest letter written for this résumé or for the job it was made for."""
    made_for = select(Tailoring.id).where(Tailoring.variant_id == resume_id)
    row = (
        await session.execute(
            select(CoverLetter.content, JobSnapshot.title)
            .join(JobSnapshot, JobSnapshot.id == CoverLetter.job_snapshot_id, isouter=True)
            .where(
                CoverLetter.owner_id == owner_id,
                CoverLetter.language == language,
                or_(CoverLetter.resume_id == resume_id, CoverLetter.tailoring_id.in_(made_for)),
            )
            .order_by(CoverLetter.created_at.desc())
            .limit(1)
        )
    ).first()
    return (row[0], row[1] or "") if row else None


async def letter_pdf(content: dict[str, Any], text: str, job: str, language: str) -> bytes:
    """A cover letter in the design of the résumé it goes with."""
    title = "نامهٔ درخواست همکاری" if language == "fa" else "Cover letter"
    page = document.letter(content, text, f"{title}{'، ' if language == 'fa' else ', '}{job}" if job else title)
    return await preview.pdf(document.html(page, language), language)


async def _package(
    content: dict[str, Any], language: str, *, design: Design, photo: str | None, name: str, letter: tuple[str, str] | None
) -> bytes:
    """Everything one application needs in one file: the résumé as PDF, Word and text, and the letter when there is one."""
    files = {
        f"{name}.pdf": await preview.pdf(document.html(content, language, design=design, photo=photo), language),
        f"{name}.docx": await asyncio.to_thread(
            DOCXRenderer().render_docx, content, language, design=design, photo=photo
        ),
        f"{name}.txt": document.text(content, language).encode(),
    }
    if letter:
        files["نامه.pdf" if language == "fa" else "Cover letter.pdf"] = await letter_pdf(content, *letter, language)
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as archive:
        for title, data in files.items():
            archive.writestr(title, data)
    return out.getvalue()


async def _make(
    content: dict[str, Any],
    format_: Format,
    language: str,
    *,
    design: Design,
    photo: str | None,
    name: str,
    key: str,
    letter: tuple[str, str] | None = None,
) -> tuple[str, str | None]:
    """``(file_id in Core, the text a machine reads from the file)``."""
    core = get_core_client()
    if format_ == "pdf":
        html = document.html(content, language, design=design, photo=photo)
        made = await core.call(
            "POST",
            "/documents/render",
            key=key,
            timeout=60,
            json={"html": html, "title": name, "locale": language},
        )
        file_id = made.get("file_id") if isinstance(made, dict) else None
        if not isinstance(file_id, str) or not file_id.strip():
            raise CoreError(502, "The renderer returned no file", "missing_rendered_file")
        try:
            url = (await core.call("GET", f"/files/{core_id('file_id', file_id)}/url", params={"ttl": 60, "for": "service"}))["url"]
            response = await core._http.get(url)
            response.raise_for_status()
            return file_id, await asyncio.to_thread(_pdf_text, response.content)
        except (CoreError, OSError, PyPdfError, ValueError, httpx.HTTPError) as exc:
            log.warning("export_not_read_back", error=type(exc).__name__)
            return file_id, None
    if format_ == "docx":
        data = await asyncio.to_thread(DOCXRenderer().render_docx, content, language, design=design, photo=photo)
        text, type_, ending = await asyncio.to_thread(_docx_text, data), DOCX_TYPE, "docx"
    elif format_ == "png":
        pdf = await preview.pdf(document.html(content, language, design=design, photo=photo), language)
        data, ending, type_ = await asyncio.to_thread(preview.pictures, pdf)
        text = await asyncio.to_thread(_pdf_text, pdf)
    elif format_ == "zip":
        data = await _package(content, language, design=design, photo=photo, name=name, letter=letter)
        text, type_, ending = "", "application/zip", "zip"
    else:
        ending, type_ = _WRITTEN[format_]
        text = {
            "txt": lambda: document.text(content, language),
            "md": lambda: document.markdown(content, language),
            "json": lambda: formats.json_resume(content, language),
            "vitrin": lambda: formats.vitrin_file(content, name),
            "tex": lambda: formats.latex(content, language, design),
        }[format_]()
        data = text.encode()
    stored = await core.store_file(name=f"{name}.{ending}", content_type=type_, data=data, purpose="resume_export")
    file_id = stored.get("file_id")
    if not isinstance(file_id, str) or not file_id.strip():
        raise CoreError(502, "The file store returned no file", "missing_stored_file")
    return file_id, text


async def create_export(
    session: AsyncSession,
    owner_id: str,
    resume: Resume,
    version: ResumeVersion,
    *,
    format_: Format,
    language: str,
    paper: Paper | None = None,
) -> Export:
    """The file looks as the résumé's design says; ``paper`` only overrides its paper size."""
    await check_claims(session, owner_id, resume.id, version.content)
    design = Design.lenient(version.content.get("design"))
    if paper:
        design = design.model_copy(update={"paper": paper})
    photo = await photos.inlined(session, owner_id, version.content) if design.photo else None
    made_for = (
        await session.execute(
            select(JobSnapshot.source, func.coalesce(JobSnapshot.source_ref, cast(JobSnapshot.id, String)))
            .join(Tailoring, Tailoring.job_snapshot_id == JobSnapshot.id)
            .where(Tailoring.variant_id == resume.id)
        )
    ).first()
    letter = await letter_for(session, owner_id, resume.id, language) if format_ == "zip" else None
    export = Export(
        id=uuid.uuid4(),
        owner_id=owner_id,
        resume_id=resume.id,
        version_id=version.id,
        template_id=design.template,
        format=format_,
        language=language,
        paper_size=design.paper,
        status="failed",
    )
    await session.commit()  # no connection waits on the renderer
    try:
        file_id, text = await _make(
            version.content,
            format_,
            language,
            design=design,
            photo=photo,
            name=file_name(version.content, version.version_no, language),
            key=str(export.id),
            letter=letter,
        )
    except (CoreError, APIException) as exc:
        # PNG and ZIP call the preview renderer, which reports an API error directly.
        if isinstance(exc, APIException) and exc.code != "PREVIEW_UNAVAILABLE":
            raise
        status = exc.status_code if isinstance(exc, APIException) else exc.status
        export.error = (exc.code or str(status))[:200]
        session.add(export)
        await session.commit()
        log.warning("export_failed", export_id=str(export.id), status=status, code=exc.code)
        raise problem(503, "export-unavailable", "The file could not be made right now. Try again later.") from exc
    export.file_id, export.status = file_id, "completed"
    if text is not None and format_ in ("pdf", "docx", "txt", "md"):  # the others are not read as a page of words
        export.round_trip_score = FidelityScorer().compute_fidelity(without_hidden(version.content), text, language)
    session.add(export)
    publish(
        session,
        "vitrin.resume.exported",
        resume.id,
        {
            "resume_id": str(resume.id),
            "owner_id": owner_id,
            "version_id": str(version.id),
            "export_id": str(export.id),
            "format": format_,
            "language": language,
            "template_id": design.template,
            "tailored_for": {"source": made_for[0], "ref": made_for[1]} if made_for else None,
            "round_trip": "passed" if (export.round_trip_score or 0) >= PASSED else "warning",
        },
    )
    try:
        await session.commit()
    except IntegrityError as exc:
        # the résumé, or the whole account, was erased meanwhile: the file must not outlive it
        await session.rollback()
        await get_core_client().delete_file(file_id)
        raise NotFoundException("Resume") from exc
    return export


async def get_export(session: AsyncSession, owner_id: str, export_id: uuid.UUID) -> Export:
    export = await session.scalar(select(Export).where(Export.id == export_id, Export.owner_id == owner_id))
    if export is None:
        raise NotFoundException("Export", str(export_id))
    return export


async def latest_pdf(session: AsyncSession, version_id: uuid.UUID, language: str) -> Export | None:
    found: Export | None = await session.scalar(
        select(Export)
        .where(
            Export.version_id == version_id,
            Export.format == "pdf",
            Export.language == language,
            Export.status == "completed",
        )
        .order_by(Export.created_at.desc())
        .limit(1)
    )
    return found


async def signed_url(export: Export, seconds: int = URL_SECONDS) -> tuple[str | None, datetime | None]:
    if export.status != "completed" or not export.file_id:
        return None, None
    url = await get_core_client().file_url(export.file_id, ttl=seconds, download=True)
    return url, datetime.now(UTC) + timedelta(seconds=seconds)


async def hand_over(export: Export, product: Literal["jooya"]) -> str:
    """Gives a finished file to another product through Core, and says where the person goes on."""
    if export.status != "completed" or not export.file_id or export.format not in ("pdf", "docx"):
        raise problem(422, "export-not-ready", "Only a finished PDF or Word file can be handed over")
    core = get_core_client()
    scan = str((await core.call("GET", f"/files/{core_id('file_id', export.file_id)}")).get("scan_status"))
    if scan == "infected":
        raise problem(422, "file-infected", "The virus check refused this file. Make the export again.")
    if scan not in ("clean", "not_scanned"):  # not_scanned: this Core has no scanner
        raise problem(409, "file-being-checked", "The file is still being checked for viruses. Try again in a minute.")
    made = await core.call(
        "POST",
        f"/products/{core_id('product', product)}/handoffs",
        json={"user_id": export.owner_id, "file_id": export.file_id, "purpose": "resume"},
    )
    return str(made["redirect_url"])
