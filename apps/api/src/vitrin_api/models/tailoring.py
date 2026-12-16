"""SQLAlchemy model for Tailoring relationships."""

import uuid
from typing import Any

from py_common.db.base import RecordModel
from sqlalchemy import ForeignKey, String
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column


class Tailoring(RecordModel):
    """Linkage between job snapshot, master resume, tailored variant, and coverage report."""

    __tablename__ = "tailorings"

    owner_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    job_snapshot_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("job_snapshots.id", ondelete="CASCADE"), index=True, nullable=False
    )
    master_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("resumes.id", ondelete="CASCADE"), index=True, nullable=False
    )
    variant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("resumes.id", ondelete="CASCADE"), index=True, nullable=False
    )

    org_id: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)  # whose plan it counts on
    mode: Mapped[str] = mapped_column(String(20), nullable=False, default="conservative")  # conservative, balanced
    language: Mapped[str] = mapped_column(String(5), nullable=False, default="en")
    needs_confirmation: Mapped[list[Any]] = mapped_column(JSONB, nullable=False, default=list)
    changes: Mapped[list[dict[str, Any]]] = mapped_column(JSONB, nullable=False, default=list)

    # { "have": [...], "maybe": [...], "missing": [...] }
    coverage: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)
