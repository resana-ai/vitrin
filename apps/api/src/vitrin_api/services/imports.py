"""Facts from an old résumé, pasted text or a LinkedIn export. Each waits for the person to confirm it."""

import asyncio
import uuid
from collections.abc import Iterable
from datetime import UTC, datetime
from typing import Any, Literal

import structlog
from py_common.errors import NotFoundException, ValidationException, problem
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from vitrin_ai.lexicon import fold
from vitrin_ai.llm import AIUnavailable, ChatModel, FactLockFailed
from vitrin_import.parsers.cv_parser import CVParser
from vitrin_import.parsers.linkedin_parser import LinkedInExportParser, UnreadableArchive

from vitrin_api.core_client import CoreError, get_core_client
from vitrin_api.models import Fact, ImportTask, Resume
from vitrin_api.render.document import web_address
from vitrin_api.render.formats import both, fluency
from vitrin_api.services import github
from vitrin_api.services.facts import grounding
from vitrin_api.services.resume_service import ResumeService, default_empty_resume

log = structlog.get_logger()

MAX_CV_BYTES = 10 * 1024 * 1024
MAX_ZIP_BYTES = 50 * 1024 * 1024
MAX_TEXT = 20_000
BULK_CONFIDENCE = 0.9
MAX_FACTS = 1000
FINAL = ("ready", "applied", "discarded", "failed")
_SIGNATURES = (
    (b"%PDF-", "application/pdf", "pdf"),
    (b"PK\x03\x04", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "docx"),
    (b"\xff\xd8\xff", "image/jpeg", "jpg"),
    (b"\x89PNG\r\n\x1a\n", "image/png", "png"),
)
_PROVENANCE = {"cv_file": "cv_import", "text": "cv_import", "linkedin_export": "linkedin_export", "github": "github"}
_SOURCE = {"cv_file": "cv_import", "text": "text_paste", "linkedin_export": "linkedin_export", "github": "github"}


async def start(
    session: AsyncSession, owner_id: str, kind: str, *, data: bytes | None, text: str | None, model: ChatModel | None
) -> ImportTask:
    """Without a model the task is only made; the caller has it read in the background."""
    if kind == "profile":
        raise problem(503, "import-unavailable", "This source is not connected to Vitrin yet")
    task = ImportTask(id=uuid.uuid4(), owner_id=owner_id, kind=kind, status="parsing")
    if kind == "github":
        found, basics = await github.read(text or "")
        if not found:
            raise problem(422, "nothing-found", "This account has no public project of its own")
        session.add(task)
        await session.flush()
        await _propose(session, task, found, basics, "github")
    elif kind == "text":
        if not text or not text.strip():
            raise ValidationException("Paste the text of your résumé")
        if len(text) > MAX_TEXT:
            raise problem(413, "text-too-large", f"Paste at most {MAX_TEXT} characters")
        session.add(task)
        if model:
            await session.commit()
            await _from_text(session, task, text, {}, model)
    elif not data:
        raise ValidationException("Choose a file")
    elif kind == "linkedin_export":
        if len(data) > MAX_ZIP_BYTES:
            raise problem(413, "file-too-large", "The export is larger than 50 MB")
        # read in memory and never kept: an export holds messages and contacts too
        try:
            parsed = await asyncio.to_thread(LinkedInExportParser.parse_archive, data)
        except UnreadableArchive as exc:
            raise problem(422, "parse-failed", str(exc)) from exc
        session.add(task)
        await session.flush()
        await _propose(session, task, parsed["facts"], parsed["basics"], "linkedin_export")
    elif kind == "cv_file":
        if len(data) > MAX_CV_BYTES:
            raise problem(413, "file-too-large", "The file is larger than 10 MB")
        kind_of = next(((type_, ext) for magic, type_, ext in _SIGNATURES if data.startswith(magic)), None)
        if kind_of is None:
            raise problem(415, "unsupported-file", "Use a PDF, Word (.docx), JPG or PNG file")
        type_, ext = kind_of
        stored = await get_core_client().store_file(
            name=f"cv.{ext}", content_type=type_, data=data, purpose="cv_import"
        )
        task.file_id = str(stored["file_id"])
        session.add(task)
        if model:
            task.status = "scanning"
            await session.commit()
            await read_file(session, task, model)
    else:
        raise ValidationException("Unknown import kind")
    if model:
        await session.commit()
    return task


async def read(session: AsyncSession, task: ImportTask, text: str | None, model: ChatModel) -> None:
    """What ``start`` left for later."""
    if text is None:
        await read_file(session, task, model)
    else:
        await _from_text(session, task, text, {}, model)


async def read_file(session: AsyncSession, task: ImportTask, model: ChatModel) -> None:
    """Parses a stored file. While Core still scans it the import stays ``scanning`` and is tried again."""
    if task.file_id is None:
        raise ValueError("This import has no file")
    try:
        parsed = await get_core_client().parse_document(file_id=task.file_id, kind="resume")
    except CoreError as exc:
        if exc.code == "scan_pending" or exc.status >= 500:
            task.status = "scanning"
            task.error = None if exc.code == "scan_pending" else "document_service_unavailable"
        else:
            task.status, task.error = "failed", (exc.code or "parse_failed")[:100]
            await _drop_file(task)
        await session.commit()
        return
    text = str(parsed.get("text") or "")
    if parsed.get("status") != "parsed" or not text.strip():
        task.status, task.error = "failed", "parse_failed"
        await _drop_file(task)
        await session.commit()
        return
    task.status = "parsing"
    await session.commit()
    await _from_text(session, task, text[:60_000], parsed.get("fields") or {}, model)
    await session.commit()


async def _from_text(
    session: AsyncSession, task: ImportTask, text: str, fields: dict[str, Any], model: ChatModel
) -> None:
    persian = sum("\u0600" <= c <= "\u06ff" for c in text) > len(text) / 4
    found, method = CVParser.from_fields(fields), "basic"
    try:
        found += await CVParser.with_ai(text, model, "fa" if persian else "en")
        method = "ai"
    except (AIUnavailable, FactLockFailed) as exc:
        log.info("import_without_ai", import_id=str(task.id), reason=type(exc).__name__)
        found += CVParser.known_terms(text)
    basics = {
        name: value["value"]
        for name in ("name", "headline", "city", "email", "phone")
        if isinstance(value := fields.get(name), dict) and value.get("value")
    }
    await _propose(session, task, found, basics, method)


async def claim(session: AsyncSession, import_id: uuid.UUID, *, stale: datetime | None = None) -> ImportTask | None:
    """Takes a waiting import, so that a retry by hand and the clean-up job never read the same file twice."""
    task = await session.scalar(select(ImportTask).where(ImportTask.id == import_id).with_for_update(skip_locked=True))
    stuck = task is not None and stale is not None and task.status == "parsing" and task.updated_at < stale
    if task is None or not task.file_id or not (task.status == "scanning" or stuck):
        await session.rollback()
        return None
    task.status, task.error, task.updated_at = "parsing", None, datetime.now(UTC)
    await session.commit()
    return task


def _key(type_: str, payload: dict[str, Any]) -> tuple[str, str]:
    parts = [payload.get(k) for k in ("company", "institution", "title", "degree", "name", "value")]
    return type_, fold(" ".join(str(p) for p in parts if p))


async def _propose(
    session: AsyncSession, task: ImportTask, found: Iterable[dict[str, Any]], basics: dict[str, Any], method: str
) -> None:
    await session.refresh(task, with_for_update=True)
    if task.status == "discarded":  # the person changed their mind while it was read
        return
    rows = await session.scalars(select(Fact).where(Fact.owner_id == task.owner_id, Fact.status != "rejected"))
    known = {_key(f.type, f.payload): str(f.id) for f in rows}
    added, conflicts = 0, []
    for item in list(found)[:MAX_FACTS]:
        key = _key(item["type"], item["payload"])
        if key in known:
            conflicts.append({"type": item["type"], "existing_fact_id": known[key]})
            continue
        fact = Fact(
            id=uuid.uuid4(),
            owner_id=task.owner_id,
            import_id=task.id,
            type=item["type"],
            payload=item["payload"],
            provenance=_PROVENANCE[task.kind],
            evidence_ref=item.get("evidence_ref"),
            confidence=item.get("confidence"),
            status="pending",
        )
        session.add(fact)
        known[key] = str(fact.id)
        added += 1
    task.extraction = {"method": method, "facts": added, "basics": basics}
    task.conflicts = [c for c in conflicts if c["existing_fact_id"]]
    task.status, task.error = "ready", None
    await session.flush()


async def own_import(session: AsyncSession, owner_id: str, import_id: uuid.UUID, *, lock: bool = False) -> ImportTask:
    stmt = select(ImportTask).where(ImportTask.id == import_id, ImportTask.owner_id == owner_id)
    task = await session.scalar(stmt.with_for_update() if lock else stmt)
    if task is None:
        raise NotFoundException("Import", str(import_id))
    return task


async def apply(
    session: AsyncSession, task: ImportTask, fact_ids: list[uuid.UUID] | None, *, title: str | None
) -> tuple[list[Fact], Resume | None]:
    """Confirms the chosen facts, or without a choice only those read with high confidence."""
    if task.status not in ("ready", "applied"):
        raise problem(409, "import-not-ready", f"The import is {task.status}")
    facts = list(await session.scalars(select(Fact).where(Fact.import_id == task.id).order_by(Fact.created_at)))
    if fact_ids is not None and not set(fact_ids) <= {f.id for f in facts}:
        raise NotFoundException("Fact", "")
    chosen = [
        f for f in facts if (f.id in fact_ids if fact_ids is not None else (f.confidence or 0) >= BULK_CONFIDENCE)
    ]
    now = datetime.now(UTC)
    for fact in chosen:
        if fact.status != "confirmed":
            fact.status, fact.confirmed_at = "confirmed", now
    task.status = "applied"
    resume = None
    if title:
        content = _content([f for f in facts if f.status == "confirmed"], (task.extraction or {}).get("basics") or {})
        resume, _ = await ResumeService(session).create_resume(
            task.owner_id, title, content=content, source=_SOURCE[task.kind], created_by="import"
        )
    await session.flush()
    return chosen, resume


def _lines(text: Any) -> list[str]:
    """A description with one achievement to a line, as people write it, becomes separate points."""
    return [line for part in str(text or "").splitlines() if (line := part.strip().lstrip("•*-–· ").strip())]


def _content(facts: list[Fact], basics: dict[str, Any]) -> dict[str, Any]:
    """resume.v1 content made of confirmed facts and nothing else."""
    content = default_empty_resume()

    for key, name in (("full_name", "name"), ("headline", "headline"), ("summary", "summary")):
        content["basics"][key] = both(basics.get(name))
    contacts: dict[str, Any] = {k: str(basics[k]) for k in ("email", "phone") if basics.get(k)}
    if basics.get("city"):
        contacts["location"] = {"city": both(basics["city"])}
    if url := web_address(basics.get("url")):
        contacts["links"] = [{"label": "", "url": url}]
    content["basics"]["contacts"] = contacts
    for fact in facts:
        p, refs = fact.payload, [str(fact.id)]
        dates = {k: str(p.get(k) or "") for k in ("start_date", "end_date")}
        lines = p.get("highlights") if isinstance(p.get("highlights"), list) else _lines(p.get("description"))
        points = [{"text": both(line), "fact_refs": refs} for line in lines or [] if line]
        if fact.type == "employment":
            content["experience"].append(
                {"company": both(p.get("company")), "position": both(p.get("title")), **dates, "highlights": points}
            )
        elif fact.type == "education":
            fields = {k: both(p.get(k)) for k in ("institution", "degree", "field_of_study")}
            content["education"].append({**fields, **dates})
        elif fact.type == "project":
            content["projects"].append(
                {
                    "name": both(p.get("name")),
                    "description": both(p.get("description")),
                    "url": web_address(p.get("url")),
                    **dates,
                }
            )
        elif fact.type == "certificate":
            content["certificates"].append(
                {
                    "name": both(p.get("name")),
                    "issuer": both(p.get("issuer")),
                    "issue_date": dates["start_date"],
                    "url": web_address(p.get("url")),
                }
            )
        elif fact.type == "award":
            content.setdefault("awards", []).append({"title": both(p.get("name")), "issuer": both(p.get("issuer"))})
        elif fact.type in ("skill", "language"):
            section, field = {"skill": ("skills", "name"), "language": ("languages", "language")}[fact.type]
            row: dict[str, Any] = {field: both(grounding(fact)["value"])}
            if fact.type == "language" and (level := fluency(p.get("level"))):
                row["level"] = level
            content[section].append(row)
    return content


async def discard(session: AsyncSession, owner_id: str, import_id: uuid.UUID) -> None:
    """Forgets the file and what was read from it. Facts the person confirmed are theirs and stay."""
    task = await own_import(session, owner_id, import_id)
    await session.commit()  # no connection waits on Core
    if task.file_id:
        await get_core_client().delete_file(task.file_id)
    task = await own_import(session, owner_id, import_id, lock=True)
    await session.execute(delete(Fact).where(Fact.import_id == task.id, Fact.status != "confirmed"))
    task.extraction, task.conflicts, task.file_id = None, None, None
    task.status, task.purged_at = "discarded", datetime.now(UTC)
    await session.flush()


async def _drop_file(task: ImportTask) -> None:
    if not task.file_id:
        return
    try:
        await get_core_client().delete_file(task.file_id)
        task.file_id = None
    except CoreError:
        log.warning("file_not_deleted", import_id=str(task.id))


ImportKind = Literal["cv_file", "text", "linkedin_export", "github", "profile"]
