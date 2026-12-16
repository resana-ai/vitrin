"""SQLAlchemy model for Fact-Grounded Cover Letter."""

import uuid
from typing import Any

from py_common.db.base import RecordModel
from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column


class CoverLetter(RecordModel):
    """Fact-locked cover letter tailored to a job posting."""

    __tablename__ = "cover_letters"

    owner_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    resume_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("resumes.id", ondelete="CASCADE"), index=True, nullable=False
    )
    job_snapshot_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("job_snapshots.id", ondelete="SET NULL"), index=True, nullable=True
    )
    tailoring_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("tailorings.id", ondelete="SET NULL"), index=True, nullable=True
    )

    language: Mapped[str] = mapped_column(String(5), nullable=False, default="en")
    tone: Mapped[str] = mapped_column(String(50), nullable=False, default="formal")  # formal, friendly
    length: Mapped[str] = mapped_column(String(50), nullable=False, default="standard")  # short, standard
    content: Mapped[str] = mapped_column(Text, nullable=False)
    fact_refs: Mapped[list[Any]] = mapped_column(JSONB, nullable=False, default=list)
