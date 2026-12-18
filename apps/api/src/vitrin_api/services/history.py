"""Private search across a person's own lists. Terms are never put in URLs.
Restrict to one owner before calculating positions. Only return the summary
needed to open the exact list page, never a file address, token or password.
"""

from datetime import date, datetime
from typing import Literal, Self
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
from sqlalchemy import Date, Text, case, cast, func, select
from sqlalchemy.dialects.postgresql import JSONPATH
from sqlalchemy.ext.asyncio import AsyncSession
from vitrin_api.models import CoverLetter, Export, Fact, ImportTask, JobSnapshot, Resume, ResumeVersion, ShareLink
from vitrin_api.text import search_alphabet, search_words


class HistoryQuery(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    query: str = Field(min_length=1, max_length=160)
    offset: int = Field(default=0, ge=0, le=100_000)
    limit: int = Field(default=10, ge=1, le=25)
    state: Literal["confirmed", "pending", "rejected"] | None = None

    @field_validator("query")
    @classmethod
    def require_words(cls, value: str) -> str:
        if not any(c.isalnum() for c in value) or not search_words(value):
            raise ValueError("Please enter a word or number")
        return value


class ExportQuery(HistoryQuery):
    # Omit the role query when using only a language or a date range.
    query: str = Field(default="", max_length=160)
    language: Literal["fa", "en"] | None = None
    from_date: date | None = None
    to_date: date | None = None

    @model_validator(mode="after")
    def valid_window(self) -> Self:
        if self.from_date and self.to_date and self.from_date > self.to_date:
            raise ValueError("The end date must not precede the start date")
        if not any((self.query, self.language, self.from_date, self.to_date)):
            raise ValueError("Choose a language, a date or a search term")
        return self


class HistoryRow(BaseModel):
    id: UUID
    title: str
    at: datetime
    position: int


class HistoryResult(BaseModel):
    total: int
    items: list[HistoryRow]


async def find_history(
    db: AsyncSession,
    owner: str,
    request: HistoryQuery,
    kind: Literal["exports", "letters", "shares", "facts", "imports"],
) -> HistoryResult:
    row: type[ImportTask | Export | ShareLink | CoverLetter | Fact]
    if kind == "imports":
        row = ImportTask
        order = ImportTask.created_at.desc()
        # Search the displayed source and status, never a file identifier,
        # the extraction payload, a conflict or an internal diagnostic.
        label = func.concat_ws(" · ", ImportTask.kind, ImportTask.status)
        sources = {
            "cv_file": "رزومه فایل résumé resume file",
            "text": "متن",
            "linkedin_export": "خروجی لینکدین linkedin export",
            "github": "گیت‌هاب",
            "profile": "پروفایل رسانا resana",
        }
        statuses = {
            "uploaded": "بارگذاری شد",
            "scanning": "در حال بررسی ویروس virus check",
            "parsing": "در حال خواندن being read",
            "ready": "آمادهٔ بررسی ready to review",
            "applied": "اضافه شد imported",
            "discarded": "کنار گذاشته‌شده",
            "failed": "خوانده نشد not read",
        }
        match = func.concat_ws(
            " ",
            label,
            case(sources, value=ImportTask.kind),
            case(statuses, value=ImportTask.status),
        )
    elif kind == "exports":
        row = Export
        order = Export.created_at.desc()
        revision = case((ResumeVersion.version_no.is_not(None), func.concat("v", ResumeVersion.version_no)))
        label = func.concat_ws(" · ", Resume.title, revision, Export.format, Export.language, Export.status)
        # A later edit must not replace the role or employer of this file in search.
        match = func.concat_ws(
            " ", label, Resume.target_job["title"].astext, Resume.target_job["company"].astext,
            cast(ResumeVersion.content["basics"]["headline"], Text),
            *(cast(func.jsonb_path_query_array(ResumeVersion.content, cast(path, JSONPATH)), Text)
              for path in ("$.experience[*].position", "$.experience[*].company")),
        )
    elif kind == "shares":
        row = ShareLink
        order = ShareLink.created_at.desc()
        label = func.concat_ws(" · ", ShareLink.purpose, Resume.title, ShareLink.mode)
        match = label
    elif kind == "letters":
        row = CoverLetter
        order = CoverLetter.created_at.desc()
        label = func.concat_ws(" · ", JobSnapshot.title, JobSnapshot.company, CoverLetter.language)
        match = func.concat_ws(" ", label, CoverLetter.content)
    else:
        row = Fact
        order = Fact.created_at.asc()
        label = func.concat_ws(" · ", Fact.type, Fact.status)
        match = func.concat_ws(" ", label, cast(Fact.payload, Text))
    position = func.row_number().over(order_by=(order, row.id)) - 1
    statement = (
        select(
            row.id,
            row.created_at.label("at"),
            label.label("title"),
            position.label("position"),
            match.label("words"),
        )
        .select_from(row)
        .where(row.owner_id == owner)
    )
    if kind == "letters":
        statement = statement.join(
            JobSnapshot,
            (JobSnapshot.id == CoverLetter.job_snapshot_id) & (JobSnapshot.owner_id == owner),
        )
    elif kind in ("exports", "shares"):
        resume_id = Export.resume_id if kind == "exports" else ShareLink.resume_id
        statement = statement.outerjoin(
            Resume, (Resume.id == resume_id) & (Resume.owner_id == owner)
        )
        if kind == "exports":
            statement = statement.outerjoin(
                ResumeVersion, (ResumeVersion.id == Export.version_id) & (ResumeVersion.resume_id == Resume.id)
            )
    elif kind == "facts" and request.state:
        statement = statement.where(Fact.status == request.state)
    all_rows = statement.subquery()
    # Keep Persian/Arabic keyboard variants, digits and zero-width spaces consistent.
    source, target = search_alphabet()
    normalized = func.translate(func.lower(all_rows.c.words), source, target)
    results = select(all_rows.c.id, all_rows.c.title, all_rows.c.at, all_rows.c.position)
    if kind == "exports" and isinstance(request, ExportQuery):
        # Preserve the unfiltered row number, which points into the regular exports list.
        if request.language:
            results = results.join(Export, Export.id == all_rows.c.id).where(Export.language == request.language)
        local_day = cast(func.timezone("Asia/Tehran", all_rows.c.at), Date)
        if request.from_date:
            results = results.where(local_day >= request.from_date)
        if request.to_date:
            results = results.where(local_day <= request.to_date)
    for part in dict.fromkeys(search_words(request.query)):
        results = results.where(normalized.contains(part, autoescape=True))
    total = await db.scalar(select(func.count()).select_from(results.subquery()))
    rows = await db.execute(
        results.order_by(all_rows.c.position).limit(request.limit).offset(request.offset)
    )
    return HistoryResult(
        total=total or 0, items=[HistoryRow.model_validate(r) for r in rows.mappings()]
    )
