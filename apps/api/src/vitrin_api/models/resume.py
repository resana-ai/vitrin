"""SQLAlchemy model for resumes (master and tailored variants)."""

import uuid
from datetime import datetime
from typing import Any

from py_common.db.base import RecordModel
from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    event,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from vitrin_api.text import search_text


class Resume(RecordModel):
    """Represents a master résumé or a derived tailored variant."""

    __tablename__ = "resumes"

    owner_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    kind: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="master",
    )
    parent_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("resumes.id", ondelete="SET NULL"),
        index=True,
        nullable=True,
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    languages: Mapped[list[str]] = mapped_column(
        ARRAY(String),
        nullable=False,
        default=lambda: ["fa", "en"],
    )
    template_id: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        default="ats_classic_v1",
    )
    target_job: Mapped[dict[str, Any] | None] = mapped_column(JSONB, nullable=True)
    current_version_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), nullable=True, index=True
    )
    label: Mapped[str | None] = mapped_column(String(100), nullable=True)
    # the title and the job in one spelling, written with the row, see below
    search_text: Mapped[str] = mapped_column(Text, nullable=False, default="", server_default="")
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    archived_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    # Relationships
    versions = relationship(
        "ResumeVersion",
        back_populates="resume",
        cascade="all, delete-orphan",
        order_by="desc(ResumeVersion.version_no)",
    )

    __table_args__ = (
        CheckConstraint("kind IN ('master', 'variant')", name="chk_resume_kind"),
        Index(
            "ix_resumes_search_text",
            "search_text",
            postgresql_using="gin",
            postgresql_ops={"search_text": "gin_trgm_ops"},
        ),
    )


@event.listens_for(Resume, "before_insert")
@event.listens_for(Resume, "before_update")
def _write_search_text(_mapper: Any, _connection: Any, resume: Resume) -> None:
    job = resume.target_job or {}
    named = [str(job[key]) for key in ("title", "company") if job.get(key)]
    resume.search_text = search_text(resume.title, resume.label, *named)
