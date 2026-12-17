"""/v1/exports: files of a résumé, downloaded from Core with a link that lasts 15 minutes."""

import uuid
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, status
from py_common.errors import problem
from pydantic import BaseModel
from sqlalchemy import select
from vitrin_api.core_auth import Principal, require_person
from vitrin_api.db import Session
from vitrin_api.services.history import ExportQuery, HistoryResult, find_history
from vitrin_api.limits import limited
from vitrin_api.models import Export, ResumeVersion
from vitrin_api.paging import Paging
from vitrin_api.services import exports, facts
from vitrin_api.services.resume_service import ResumeService

router = APIRouter(prefix="/v1/exports", tags=["Exports"])

Exporter = Annotated[Principal, Depends(require_person("vitrin.exports:write"))]
Owner = Annotated[Principal, Depends(require_person("vitrin.exports:write", human_only=True))]


class HandoffRequest(BaseModel):
    product: Literal["jooya"]


class CreateExportRequest(BaseModel):
    resume_id: uuid.UUID | None = None
    version_id: uuid.UUID | None = None
    format: Literal["pdf", "docx", "txt", "md", "json", "vitrin", "tex", "png", "zip"] = "pdf"
    language: Literal["fa", "en"] = "fa"
    paper_size: Literal["A4", "Letter"] | None = None  # as the design says


async def view(export: Export, *, link: bool = True) -> dict[str, Any]:
    url, expires = await exports.signed_url(export) if link else (None, None)
    return {
        "id": str(export.id),
        "resume_id": str(export.resume_id),
        "version_id": str(export.version_id) if export.version_id else None,
        "format": export.format,
        "language": export.language,
        "paper_size": export.paper_size,
        "round_trip_score": export.round_trip_score,
        "status": export.status,
        "error": export.error,
        "created_at": export.created_at.isoformat(),
        "url": url,
        "expires_at": expires.isoformat() if expires else None,
    }


@router.post("", status_code=status.HTTP_201_CREATED, dependencies=[Depends(limited("files"))])
async def create_export(body: CreateExportRequest, who: Exporter, session: Session) -> dict[str, Any]:
    resume, version = await ResumeService(session).resolve(who.sub, body.resume_id, body.version_id)
    export = await exports.create_export(
        session, who.sub, resume, version, format_=body.format, language=body.language, paper=body.paper_size
    )
    return await view(export)


@router.get("")
async def list_exports(who: Exporter, session: Session, page: Paging) -> list[dict[str, Any]]:
    rows = await session.execute(
        page.of(
            select(Export, ResumeVersion.version_no)
            .outerjoin(
                ResumeVersion,
                (ResumeVersion.id == Export.version_id) & (ResumeVersion.resume_id == Export.resume_id),
            )
            .where(Export.owner_id == who.sub)
            .order_by(Export.created_at.desc(), Export.id)
        )
    )
    return [dict(await view(row, link=False), version_no=number) for row, number in rows]


@router.post("/search")
async def find_exports(
    who: Annotated[Principal, Depends(require_person("vitrin.exports:write", human_only=True))],
    session: Session,
    body: ExportQuery,
) -> HistoryResult:
    """Search by role or resume with an exact language and inclusive Tehran dates. Keep list positions."""
    return await find_history(session, who.sub, body, "exports")


@router.get("/{export_id}")
async def get_export(export_id: uuid.UUID, who: Exporter, session: Session) -> dict[str, Any]:
    """The export with a fresh download link."""
    export = await exports.get_export(session, who.sub, export_id)
    await session.commit()  # no connection waits on Core
    return await view(export)


@router.post("/{export_id}/handoff", status_code=status.HTTP_201_CREATED)
async def hand_over(export_id: uuid.UUID, body: HandoffRequest, who: Owner, session: Session) -> dict[str, str]:
    """Hands the file to another product. The person confirms there too before it is kept."""
    export = await exports.get_export(session, who.sub, export_id)
    if export.version_id is None:
        raise problem(422, "export-not-ready", "Make a new export to review the source version first.")
    resume, version = await ResumeService(session).resolve(who.sub, None, export.version_id)
    await facts.check_claims(session, who.sub, resume.id, version.content)
    await session.commit()  # no connection waits on Core
    return {"redirect_url": await exports.hand_over(export, body.product)}
