"""/v1/sendings: a résumé sent to somebody by e-mail, by the person's own hand."""

import re
import uuid
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select
from vitrin_api.core_auth import Principal, require_person
from vitrin_api.db import Session
from vitrin_api.models import Sending
from vitrin_api.paging import Paging
from vitrin_api.services import sendings, shares
from vitrin_api.services.resume_service import ResumeService

router = APIRouter(prefix="/v1/sendings", tags=["Sending"])

Sender = Annotated[Principal, Depends(require_person("vitrin.shares:write", human_only=True))]


class Draft(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    language: Literal["fa", "en"] = "fa"
    password: str | None = Field(default=None, min_length=6, max_length=100)


class SendRequest(Draft):
    id: uuid.UUID
    resume_id: uuid.UUID | None = None
    version_id: uuid.UUID | None = None
    to: str = Field(max_length=320)
    subject: str = Field(min_length=1, max_length=200)
    allow_download: bool = True

    @field_validator("to")
    @classmethod
    def _one_address(cls, value: str) -> str:
        value = value.strip()
        if not re.fullmatch(r"[^\s@,;<>\"]{1,64}@[^\s@,;<>\".]+(\.[^\s@,;<>\".]+)+", value):
            raise ValueError("one e-mail address")
        return value

    @field_validator("subject")
    @classmethod
    def _one_line(cls, value: str) -> str:
        return " ".join(value.split())


@router.post("/draft")
async def draft(body: Draft, who: Sender) -> dict[str, str]:
    """The message as it will arrive. Nothing is sent; the link is made when it is."""
    reply_to = await sendings.address_of(who.sub)
    locked = body.password is not None
    url = shares.share_url("…")
    return {"body": sendings.letter(body.message, url, reply_to, language=body.language, locked=locked)}


@router.post("", status_code=status.HTTP_201_CREATED)
async def send(body: SendRequest, who: Sender, session: Session) -> dict[str, Any]:
    resume, version = await ResumeService(session).resolve(who.sub, body.resume_id, body.version_id)
    sent = await sendings.send(
        session,
        who.sub,
        resume,
        version,
        sending_id=body.id,
        to=body.to,
        subject=body.subject,
        message=body.message,
        language=body.language,
        allow_download=body.allow_download,
        password=body.password,
    )
    return sendings.view(sent)


@router.get("")
async def list_sendings(who: Sender, session: Session, page: Paging) -> list[dict[str, Any]]:
    rows = list(
        await session.scalars(
            page.of(select(Sending).where(Sending.owner_id == who.sub).order_by(Sending.created_at.desc()))
        )
    )
    await sendings.refresh(session, rows)
    return [sendings.view(row) for row in rows]
