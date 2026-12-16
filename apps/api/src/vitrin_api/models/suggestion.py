"""SQLAlchemy model for AI suggestions with Fact-Lock provenance."""

import uuid
from typing import Any

from py_common.db.base import RecordModel
from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column


class Suggestion(RecordModel):
    """Fact-locked rewrite and content suggestion for resume nodes."""

    __tablename__ = "suggestions"

    owner_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    resume_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("resumes.id", ondelete="CASCADE"), index=True, nullable=False
    )
    analysis_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("analyses.id", ondelete="SET NULL"), index=True, nullable=True
    )

    path: Mapped[str] = mapped_column(String(255), nullable=False)  # JSON pointer/path
    before: Mapped[str] = mapped_column(Text, nullable=False)
    after: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(
        String(50), nullable=False, default="pending"
    )  # pending, accepted, edited, rejected, stale, blocked, inherited

    fact_refs: Mapped[list[Any]] = mapped_column(
        JSONB, nullable=False, default=list
    )  # List of Fact UUIDs backing this suggestion
