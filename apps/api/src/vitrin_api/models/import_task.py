"""SQLAlchemy model for document and archive ingestion tasks."""

from datetime import datetime
from typing import Any

from py_common.db.base import RecordModel
from sqlalchemy import CheckConstraint, DateTime, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column


class ImportTask(RecordModel):
    """Tracks asynchronous CV, LinkedIn, and GitHub ingestion workflows."""

    __tablename__ = "import_tasks"

    owner_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    kind: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )
    file_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    status: Mapped[str] = mapped_column(
        String(30),
        index=True,
        nullable=False,
        default="uploaded",
    )
    error: Mapped[str | None] = mapped_column(String(100), nullable=True)
    extraction: Mapped[dict[str, Any] | None] = mapped_column(JSONB, nullable=True)
    conflicts: Mapped[list[dict[str, Any]] | None] = mapped_column(JSONB, nullable=True)
    purged_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    __table_args__ = (
        CheckConstraint(
            "kind IN ('cv_file', 'text', 'linkedin_export', 'github', 'profile')",
            name="chk_import_kind",
        ),
        CheckConstraint(
            "status IN ('uploaded', 'scanning', 'parsing', 'ready', 'applied', 'discarded', 'failed')",
            name="chk_import_status",
        ),
    )
