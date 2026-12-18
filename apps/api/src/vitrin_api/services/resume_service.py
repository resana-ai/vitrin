"""Résumés, their immutable versions, optimistic locking and JSON Patch. Every read filters on the owner."""

import copy
import json
import re
import uuid
from datetime import UTC, datetime
from typing import Any, Literal

from py_common.errors import NotFoundException, ValidationException, problem
from pydantic import ValidationError
from sqlalchemy import ColumnElement, Select, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from vitrin_api.models import Page, Resume, ResumeVersion, ShareLink
from vitrin_api.render.design import Design
from vitrin_api.services.facts import carry_claims
from vitrin_api.services.outbox import publish
from vitrin_api.text import search_words

type Sort = Literal["updated", "created", "title"]

MAX_CONTENT_BYTES = 500_000
SECTIONS = ("experience", "education", "projects", "certificates", "skills", "languages")
MORE_SECTIONS = ("awards", "publications", "volunteering", "courses", "references")
MAX_OWN_SECTIONS = 8
_OWN_ID = re.compile(r"[A-Za-z0-9_-]{1,64}")


def default_empty_resume() -> dict[str, Any]:
    """An empty résumé: no example name or address that could end up in a real one."""
    blank = {"fa": "", "en": ""}
    return {
        "schema_version": "resume.v1",
        "basics": {"full_name": dict(blank), "headline": dict(blank), "summary": dict(blank), "contacts": {}},
        **{section: [] for section in SECTIONS},
    }


def check_content(content: Any) -> dict[str, Any]:
    """The shape everything downstream relies on; what the texts say is the person's business."""
    if not isinstance(content, dict):
        raise ValidationException("The résumé content must be an object")
    if len(json.dumps(content, ensure_ascii=False).encode()) > MAX_CONTENT_BYTES:
        raise problem(413, "resume-too-large", "The résumé is larger than 500 KB")
    basics = content.get("basics")
    if basics is None:
        basics = {}
    if not isinstance(basics, dict) or not isinstance(basics.get("contacts") or {}, dict):
        raise ValidationException("basics and basics.contacts must be objects")
    if basics.get("photo") is not None and not _is_uuid(basics["photo"]):
        raise ValidationException("basics.photo must be the id of a picture")
    if content.get("design") is not None:
        _check_design(content["design"])
    for section, items in ((s, content.get(s)) for s in (*SECTIONS, *MORE_SECTIONS)):
        if items is not None:
            _check_items(section, items, loose=section in ("skills", "languages"))
    own = content.get("custom")
    if own is not None:
        if not isinstance(own, list) or len(own) > MAX_OWN_SECTIONS or not all(isinstance(s, dict) for s in own):
            raise ValidationException(f"custom must be a list of at most {MAX_OWN_SECTIONS} sections")
        ids = [s.get("id") for s in own]
        if len(set(map(str, ids))) != len(ids) or not all(isinstance(i, str) and _OWN_ID.fullmatch(i) for i in ids):
            raise ValidationException("Every own section needs an id of its own")
        for section in own:
            _check_items("custom", section.get("items") or [])
    return content


def _is_uuid(value: Any) -> bool:
    try:
        return isinstance(value, str) and bool(uuid.UUID(value))
    except ValueError:
        return False


def _check_design(design: Any) -> None:
    if not isinstance(design, dict):
        raise ValidationException("design must be an object")
    try:
        Design.of(design)
    except ValidationError as exc:
        wrong = ", ".join(sorted({".".join(map(str, e["loc"])) or "design" for e in exc.errors()}))
        raise ValidationException(f"The design has a wrong value: {wrong}") from exc


def _check_items(section: str, items: Any, *, loose: bool = False) -> None:
    if not isinstance(items, list) or not all(isinstance(i, dict) or (loose and isinstance(i, str)) for i in items):
        raise ValidationException(f"{section} must be a list of objects")
    for item in items:
        if isinstance(item, dict) and not isinstance(item.get("highlights") or [], list):
            raise ValidationException(f"{section} highlights must be a list")


def _step(node: Any, part: str) -> Any:
    if isinstance(node, dict) and part in node:
        return node[part]
    if isinstance(node, list) and part.isdigit() and int(part) < len(node):
        return node[int(part)]
    raise ValidationException(f"The patch path has no '{part}'")


def apply_json_patch(doc: dict[str, Any], patches: list[dict[str, Any]]) -> dict[str, Any]:
    """RFC 6902 ``add``, ``replace``, ``remove`` and ``test``. One bad operation refuses the whole patch."""
    result: Any = copy.deepcopy(doc)
    for patch in patches:
        if not isinstance(patch, dict) or patch.get("op") not in ("add", "replace", "remove", "test"):
            raise ValidationException("A patch operation must be add, replace, remove or test")
        op, path, value = patch["op"], patch.get("path"), copy.deepcopy(patch.get("value"))
        if not isinstance(path, str) or (path and not path.startswith("/")) or (op != "remove" and "value" not in patch):
            raise ValidationException("A patch operation needs a path and a value")
        if path == "":
            if op == "remove":
                raise ValidationException("The whole résumé cannot be removed")
            if op == "test" and result != value:
                raise ValidationException("The patch test failed")
            result = value
            continue
        *parents, last = (p.replace("~1", "/").replace("~0", "~") for p in path[1:].split("/"))
        node = result
        for part in parents:
            node = _step(node, part)
        if op == "test":
            if _step(node, last) != value:
                raise ValidationException("The patch test failed")
        elif op == "add" and isinstance(node, dict):
            node[last] = value
        elif op == "add" and isinstance(node, list):
            index = len(node) if last == "-" else int(last) if last.isdigit() else -1
            if not 0 <= index <= len(node):
                raise ValidationException(f"The patch path has no '{last}'")
            node.insert(index, value)
        else:
            _step(node, last)  # must exist
            key: Any = int(last) if isinstance(node, list) else last
            if op == "remove":
                del node[key]
            else:
                node[key] = value
    if not isinstance(result, dict):
        raise ValidationException("The résumé content must be an object")
    return result


class ResumeService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def list_resumes(
        self,
        owner_id: str,
        *,
        kind: str | None = None,
        query: str | None = None,
        language: str | None = None,
        ids: list[uuid.UUID] | None = None,
        sort: Sort = "updated",
        limit: int = 100,
        offset: int = 0,
        deleted: bool = False,
    ) -> list[Resume]:
        stmt = self._listed(owner_id, kind=kind, query=query, language=language, ids=ids, deleted=deleted)
        orders: dict[Sort, ColumnElement[Any]] = {
            "updated": Resume.updated_at.desc(),
            "created": Resume.created_at.desc(),
            "title": Resume.search_text.asc(),
        }
        rows = await self.session.scalars(stmt.order_by(orders[sort], Resume.id).limit(limit).offset(offset))
        return list(rows)

    async def count_resumes(
        self,
        owner_id: str,
        *,
        kind: str | None = None,
        query: str | None = None,
        language: str | None = None,
        ids: list[uuid.UUID] | None = None,
        deleted: bool = False,
    ) -> int:
        """How many the same filters find, over all pages."""
        stmt = self._listed(owner_id, kind=kind, query=query, language=language, ids=ids, deleted=deleted)
        return await self.session.scalar(select(func.count()).select_from(stmt.subquery())) or 0

    @staticmethod
    def _listed(
        owner_id: str,
        *,
        kind: str | None,
        query: str | None,
        language: str | None,
        ids: list[uuid.UUID] | None,
        deleted: bool,
    ) -> Select[Resume]:
        stmt = select(Resume).where(Resume.owner_id == owner_id)
        stmt = stmt.where(Resume.deleted_at.is_not(None) if deleted else Resume.deleted_at.is_(None))
        if kind:
            stmt = stmt.where(Resume.kind == kind)
        if language:
            stmt = stmt.where(Resume.languages.contains([language]))
        if ids is not None:
            stmt = stmt.where(Resume.id.in_(ids))
        for word in search_words(query or ""):
            stmt = stmt.where(Resume.search_text.contains(word, autoescape=True))
        return stmt

    async def get_resume(
        self, owner_id: str, resume_id: uuid.UUID, *, lock: bool = False, deleted: bool = False
    ) -> Resume:
        stmt = select(Resume).where(Resume.id == resume_id, Resume.owner_id == owner_id)
        stmt = stmt.where(Resume.deleted_at.is_not(None) if deleted else Resume.deleted_at.is_(None))
        resume = await self.session.scalar(stmt.with_for_update() if lock else stmt)
        if resume is None:
            raise NotFoundException("Resume", str(resume_id))
        return resume

    async def current(self, owner_id: str, resume_id: uuid.UUID) -> tuple[Resume, ResumeVersion]:
        resume = await self.get_resume(owner_id, resume_id)
        version = await self.session.get(ResumeVersion, resume.current_version_id)
        if version is None:
            raise NotFoundException("Resume", str(resume_id))
        return resume, version

    async def resolve(
        self, owner_id: str, resume_id: uuid.UUID | None, version_id: uuid.UUID | None
    ) -> tuple[Resume, ResumeVersion]:
        """A chosen version, or the current one of a résumé. Exactly one of the two is given."""
        if (resume_id is None) == (version_id is None):
            raise ValidationException("Give resume_id or version_id, not both")
        if resume_id is not None:
            return await self.current(owner_id, resume_id)
        version = await self.session.get(ResumeVersion, version_id)
        if version is None:
            raise NotFoundException("Version", str(version_id))
        try:
            return await self.get_resume(owner_id, version.resume_id), version
        except NotFoundException:
            raise NotFoundException("Version", str(version_id)) from None

    async def create_resume(
        self,
        owner_id: str,
        title: str,
        *,
        template_id: str = "ats_classic_v1",
        languages: list[str] | None = None,
        content: dict[str, Any] | None = None,
        source: str = "scratch",
        kind: str = "master",
        parent_id: uuid.UUID | None = None,
        target_job: dict[str, Any] | None = None,
        created_by: str = "user",
    ) -> tuple[Resume, ResumeVersion]:
        resume = Resume(
            id=uuid.uuid4(),
            owner_id=owner_id,
            title=title,
            template_id=template_id,
            languages=languages or ["fa", "en"],
            kind=kind,
            parent_id=parent_id,
            target_job=target_job,
            version=1,
        )
        version = ResumeVersion(
            id=uuid.uuid4(),
            resume_id=resume.id,
            version_no=1,
            content=check_content(content) if content is not None else default_empty_resume(),
            created_by=created_by,
        )
        resume.current_version_id = version.id
        self.session.add(resume)
        await self.session.flush()
        self.session.add(version)
        publish(
            self.session,
            "vitrin.resume.created",
            resume.id,
            {
                "resume_id": str(resume.id),
                "owner_id": owner_id,
                "kind": kind,
                "languages": resume.languages,
                "source": source,
            },
        )
        await self.session.flush()
        return resume, version

    async def patch_resume(
        self, owner_id: str, resume_id: uuid.UUID, expected_version: int, change: Any, created_by: str = "user"
    ) -> tuple[Resume, ResumeVersion]:
        """``change`` is a JSON Patch list, ``{"content": …}`` or the whole content."""
        resume = await self.get_resume(owner_id, resume_id, lock=True)
        if resume.version != expected_version:
            raise problem(
                412,
                "version-conflict",
                f"The résumé is at revision {resume.version}, not {expected_version}",
                current_revision=resume.version,
            )
        latest = await self.session.get(ResumeVersion, resume.current_version_id)
        last_no = await self.session.scalar(
            select(ResumeVersion.version_no)
            .where(ResumeVersion.resume_id == resume.id)
            .order_by(ResumeVersion.version_no.desc())
            .limit(1)
        )
        if isinstance(change, list):
            content = apply_json_patch(latest.content if latest else {}, change)
        elif isinstance(change, dict) and "content" in change:
            content = change["content"]
        else:
            content = change
        version = ResumeVersion(
            id=uuid.uuid4(),
            resume_id=resume.id,
            version_no=(last_no or 0) + 1,
            content=check_content(content),
            created_by=created_by,
        )
        self.session.add(version)
        resume.version += 1
        resume.current_version_id = version.id
        await self.session.flush()
        return resume, version

    async def rename(self, owner_id: str, resume_id: uuid.UUID, title: str) -> Resume:
        """The title is not part of the content: no version is made and an open editor keeps its revision."""
        resume = await self.get_resume(owner_id, resume_id, lock=True)
        resume.title = title
        return resume

    async def duplicate(self, owner_id: str, resume_id: uuid.UUID, title: str | None) -> tuple[Resume, ResumeVersion]:
        original, version = await self.current(owner_id, resume_id)
        duplicate, saved = await self.create_resume(
            owner_id,
            title or original.title,
            template_id=original.template_id,
            languages=original.languages,
            content=version.content,
            source="duplicate",
        )
        await carry_claims(self.session, owner_id, original.id, duplicate.id, saved.content)
        return duplicate, saved

    async def delete_resume(self, owner_id: str, resume_id: uuid.UUID) -> None:
        """To the trash for 30 days. Whatever showed it to others stops at once and does not come back."""
        from vitrin_api.services.pages import unpublish

        resume = await self.get_resume(owner_id, resume_id, lock=True)
        now = datetime.now(UTC)
        resume.deleted_at = now
        await self.session.execute(
            update(ShareLink)
            .where(ShareLink.resume_id == resume.id, ShareLink.revoked_at.is_(None))
            .values(revoked_at=now)
        )
        page = await self.session.scalar(select(Page).where(Page.resume_id == resume.id).with_for_update())
        if page is not None and page.status in ("published", "unlisted"):
            unpublish(self.session, page, "owner")

    async def undelete_resume(self, owner_id: str, resume_id: uuid.UUID) -> Resume:
        resume = await self.get_resume(owner_id, resume_id, lock=True, deleted=True)
        resume.deleted_at = None
        return resume
