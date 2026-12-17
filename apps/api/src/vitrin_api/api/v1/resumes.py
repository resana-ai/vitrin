"""/v1/resumes. An agent changes a résumé only through a tool of Vitrin; new words wait for the person (mcp/)."""

import re
import uuid
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Body, Depends, File, Header, Query, Response, UploadFile, status
from py_common.errors import NotFoundException, problem
from pydantic import BaseModel, Field
from sqlalchemy import select
from vitrin_api.core_auth import Principal, require_person
from vitrin_api.db import Session
from vitrin_api.limits import limited
from vitrin_api.models import Resume, ResumeVersion
from vitrin_api.render import document, formats
from vitrin_api.render.design import Design
from vitrin_api.services import base, preview, shares
from vitrin_api.services.resume_service import MAX_CONTENT_BYTES, ResumeService, check_content
from vitrin_api.paging import LongPaging

def _by(who: Principal) -> str:
    """Kept with every version, so that the person sees which ones the assistant made."""
    return "mcp" if who.agent else "user"


router = APIRouter(prefix="/v1/resumes", tags=["Resumes"])

Reader = Annotated[Principal, Depends(require_person("vitrin.resumes:read"))]
Writer = Annotated[Principal, Depends(require_person("vitrin.resumes:write", human_only=True))]


class CreateResumeBody(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    template_id: Literal["ats_classic_v1"] = "ats_classic_v1"
    languages: list[Literal["fa", "en"]] = Field(default=["fa", "en"], min_length=1, max_length=2)
    content: dict[str, Any] | None = None


class DuplicateBody(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)


class BaseChangesBody(BaseModel):
    base_version_id: uuid.UUID
    take: list[Annotated[str, Field(max_length=16)]] = Field(default=[], max_length=200)
    leave_rest: bool = False


class TitleBody(BaseModel):
    title: str = Field(min_length=1, max_length=255)


def summary(resume: Resume) -> dict[str, Any]:
    return {
        "id": str(resume.id),
        "title": resume.title,
        "kind": resume.kind,
        "parent_id": str(resume.parent_id) if resume.parent_id else None,
        "target_job": resume.target_job,
        "languages": resume.languages,
        "template_id": resume.template_id,
        "version": resume.version,
        "updated_at": resume.updated_at.isoformat(),
        "deleted_at": resume.deleted_at.isoformat() if resume.deleted_at else None,
    }


def detail(resume: Resume, version: ResumeVersion, response: Response) -> dict[str, Any]:
    response.headers["ETag"] = f'"{resume.version}"'
    return {
        **summary(resume),
        "current_version": {
            "id": str(version.id),
            "version_no": version.version_no,
            "created_by": version.created_by,
            "content": version.content,
        },
    }


@router.get("")
async def list_resumes(
    who: Reader,
    session: Session,
    response: Response,
    kind: Literal["master", "variant"] | None = None,
    q: Annotated[str | None, Query(max_length=200)] = None,
    language: Literal["fa", "en"] | None = None,
    ids: Annotated[list[uuid.UUID] | None, Query(max_length=100)] = None,
    sort: Literal["updated", "created", "title"] = "updated",
    limit: Annotated[int, Query(ge=1, le=100)] = 100,
    offset: Annotated[int, Query(ge=0)] = 0,
    deleted: bool = False,
) -> list[dict[str, Any]]:
    """``q`` finds words of the title, the job and the company; ``ids`` only these; ``deleted`` lists the trash instead.

    ``X-Total-Count`` says how many there are over all pages.
    """
    service = ResumeService(session)
    rows = await service.list_resumes(
        who.sub, kind=kind, query=q, language=language, ids=ids, sort=sort, limit=limit, offset=offset, deleted=deleted
    )
    total = await service.count_resumes(who.sub, kind=kind, query=q, language=language, ids=ids, deleted=deleted)
    response.headers["X-Total-Count"] = str(total)
    parents = await session.execute(
        select(Resume.id, Resume.title).where(
            Resume.owner_id == who.sub, Resume.id.in_([r.parent_id for r in rows if r.parent_id])
        )
    )
    titles = {row.id: row.title for row in parents}
    return [summary(r) | {"parent_title": titles.get(r.parent_id) if r.parent_id else None} for r in rows]


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_resume(body: CreateResumeBody, response: Response, who: Writer, session: Session) -> dict[str, Any]:
    resume, version = await ResumeService(session).create_resume(
        who.sub,
        body.title,
        template_id=body.template_id,
        languages=list(body.languages),
        content=body.content,
        created_by=_by(who),
    )
    return detail(resume, version, response)


@router.post("/read")
async def read_file(who: Writer, file: Annotated[UploadFile, File()]) -> dict[str, Any]:
    """Reads a JSON Resume or a Vitrin file. The person looks at it first, then creates the résumé from it."""
    data = await file.read(MAX_CONTENT_BYTES * 2 + 1)
    if len(data) > MAX_CONTENT_BYTES * 2:
        raise problem(413, "file-too-large", "The file is larger than 1 MB")
    kind, title, content, left_out = formats.read(data)
    return {"format": kind, "title": title, "content": check_content(content), "left_out": left_out}


@router.get("/{resume_id}")
async def get_resume(resume_id: uuid.UUID, response: Response, who: Reader, session: Session) -> dict[str, Any]:
    resume, version = await ResumeService(session).current(who.sub, resume_id)
    return detail(resume, version, response)


@router.patch("/{resume_id}")
async def patch_resume(
    resume_id: uuid.UUID,
    response: Response,
    who: Writer,
    session: Session,
    body: Annotated[Any, Body()],
    if_match: Annotated[str | None, Header()] = None,
) -> dict[str, Any]:
    """Autosave. ``If-Match`` names the revision the change was made on."""
    revision = re.fullmatch(r'(?:W/)?"?(\d{1,9})"?', if_match or "")
    if revision is None:
        raise problem(412, "version-conflict", "Send the revision you edited in If-Match")
    resume, version = await ResumeService(session).patch_resume(who.sub, resume_id, int(revision[1]), body, _by(who))
    return detail(resume, version, response)


@router.put("/{resume_id}/title")
async def rename_resume(resume_id: uuid.UUID, body: TitleBody, who: Writer, session: Session) -> dict[str, Any]:
    return summary(await ResumeService(session).rename(who.sub, resume_id, body.title))


@router.get("/{resume_id}/versions")
async def list_versions(resume_id: uuid.UUID, who: Reader, session: Session, page: LongPaging) -> list[dict[str, Any]]:
    resume = await ResumeService(session).get_resume(who.sub, resume_id)
    rows = await session.execute(
        page.of(
            select(ResumeVersion.id, ResumeVersion.version_no, ResumeVersion.created_by, ResumeVersion.created_at)
            .where(ResumeVersion.resume_id == resume.id)
            .order_by(ResumeVersion.version_no.desc())
        )
    )
    return [
        {"id": str(r.id), "version_no": r.version_no, "created_by": r.created_by, "created_at": r.created_at.isoformat()}
        for r in rows
    ]


@router.get("/{resume_id}/versions/{version_id}")
async def get_version(resume_id: uuid.UUID, version_id: uuid.UUID, who: Reader, session: Session) -> dict[str, Any]:
    resume, version = await ResumeService(session).resolve(who.sub, None, version_id)
    if resume.id != resume_id:
        raise NotFoundException("Version", str(version_id))
    return {"id": str(version.id), "version_no": version.version_no, "content": version.content}


@router.get("/{resume_id}/preview", dependencies=[Depends(limited("files"))])
async def preview_resume(
    resume_id: uuid.UUID,
    who: Reader,
    session: Session,
    language: Literal["fa", "en"] = "fa",
    version_id: uuid.UUID | None = None,
    audience: Literal["owner", "recipient"] = "owner",
    show_contacts: bool = False,
) -> dict[str, Any]:
    """Render saved pages. Recipient mode applies share-link redactions without issuing a link or recording a visit."""
    if version_id is None:
        _, version = await ResumeService(session).current(who.sub, resume_id)
    else:
        resume, version = await ResumeService(session).resolve(who.sub, None, version_id)
        if resume.id != resume_id:
            raise NotFoundException("Version", str(version_id))
    if audience == "recipient":
        content = shares.recipient_content(version.content, show_contacts=show_contacts)
        shown = await preview.pages(session, who.sub, content, language)
        return {
            "audience": audience, "show_contacts": show_contacts, "version_no": version.version_no,
            "pages": shown["pages"], "count": shown["count"], "text": shown["text"],
        }
    return {
        **await preview.pages(session, who.sub, version.content, language),
        "design": Design.lenient(version.content.get("design")).model_dump(),
        "sections": document.sections(version.content, language),
    }


@router.post("/{resume_id}/fit", dependencies=[Depends(limited("files"))])
async def fit_resume(
    resume_id: uuid.UUID, who: Writer, session: Session, language: Annotated[Literal["fa", "en"], Query()] = "fa"
) -> dict[str, Any]:
    """The size and spacing that would put it on one page. The person decides whether to use them."""
    _, version = await ResumeService(session).current(who.sub, resume_id)
    return await preview.fit(session, who.sub, version.content, language)


@router.get("/{resume_id}/base")
async def compare_with_base(resume_id: uuid.UUID, who: Reader, session: Session) -> dict[str, Any]:
    """For a copy made for a job: what changed since in the résumé it came from, and both texts to compare."""
    return await base.compare(session, who.sub, resume_id)


@router.post("/{resume_id}/base")
async def take_from_base(resume_id: uuid.UUID, body: BaseChangesBody, who: Writer, session: Session) -> dict[str, Any]:
    return await base.settle(
        session, who.sub, resume_id, base_version=body.base_version_id, take_ids=body.take, leave=body.leave_rest,
        created_by=_by(who),
    )


@router.post("/{resume_id}/duplicate", status_code=status.HTTP_201_CREATED)
async def duplicate_resume(
    resume_id: uuid.UUID, body: DuplicateBody, response: Response, who: Writer, session: Session
) -> dict[str, Any]:
    resume, version = await ResumeService(session).duplicate(who.sub, resume_id, body.title)
    return detail(resume, version, response)


@router.delete("/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_resume(resume_id: uuid.UUID, who: Writer, session: Session) -> None:
    """To the trash for 30 days; its public page and share links stop at once."""
    await ResumeService(session).delete_resume(who.sub, resume_id)


@router.post("/{resume_id}/undelete")
async def undelete_resume(resume_id: uuid.UUID, who: Writer, session: Session) -> dict[str, Any]:
    return summary(await ResumeService(session).undelete_resume(who.sub, resume_id))
