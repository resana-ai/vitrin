"""SQLAlchemy model for document exports (PDF, DOCX, TXT)."""

import uuid

from py_common.db.base import RecordModel
from sqlalchemy import Float, ForeignKey, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column


class Export(RecordModel):
    """Document export snapshot record with round-trip fidelity score."""

    __tablename__ = "exports"

    owner_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    resume_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("resumes.id", ondelete="CASCADE"), index=True, nullable=False
    )

    version_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("resume_versions.id", ondelete="CASCADE"), index=True, nullable=True
    )
    template_id: Mapped[str] = mapped_column(String(100), nullable=False, default="ats_classic_v1")
    format: Mapped[str] = mapped_column(String(10), nullable=False)  # pdf, docx, txt
    language: Mapped[str] = mapped_column(String(5), nullable=False, default="fa")  # fa, en
    paper_size: Mapped[str] = mapped_column(String(10), nullable=False, default="A4")  # A4, Letter
    # how much of the résumé a machine reads back from the finished file; empty when that could not be checked
    round_trip_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False)  # completed, failed
    file_id: Mapped[str | None] = mapped_column(String(100), nullable=True)  # in Core Files
    error: Mapped[str | None] = mapped_column(String(200), nullable=True)
