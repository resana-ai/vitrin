"""SQLAlchemy model for atomic career facts in the Fact Ledger."""

import uuid
from datetime import datetime
from typing import Any

from py_common.db.base import RecordModel
from sqlalchemy import CheckConstraint, DateTime, Float, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column


class Fact(RecordModel):
    """Represents an atomic verifiable career fact in the user's Fact Ledger."""

    __tablename__ = "facts"

    owner_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    type: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )
    payload: Mapped[dict[str, Any]] = mapped_column(
        JSONB,
        nullable=False,
    )
    provenance: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )
    evidence_ref: Mapped[str | None] = mapped_column(Text, nullable=True)
    import_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("import_tasks.id", ondelete="SET NULL"), index=True, nullable=True
    )
    # how sure the reader of a file was; empty when nothing measured it
    confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="pending",
    )
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        CheckConstraint(
            "type IN ('employment', 'education', 'project', 'skill', 'metric', 'certificate', 'language', 'award')",
            name="chk_fact_type",
        ),
        CheckConstraint(
            "provenance IN ('manual', 'cv_import', 'linkedin_export', 'github', 'profile_sync', 'user_answer')",
            name="chk_fact_provenance",
        ),
        CheckConstraint(
            "status IN ('confirmed', 'pending', 'rejected')",
            name="chk_fact_status",
        ),
    )
