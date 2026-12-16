"""SQLAlchemy model for JobSnapshot."""

from typing import Any

from py_common.db.base import RecordModel
from sqlalchemy import String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column


class JobSnapshot(RecordModel):
    """Snapshot of target job posting with extracted requirements."""

    __tablename__ = "job_snapshots"

    owner_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    title: Mapped[str | None] = mapped_column(String(255), nullable=True)
    company: Mapped[str | None] = mapped_column(String(255), nullable=True)
    source: Mapped[str] = mapped_column(String(50), nullable=False)  # text, url, jaryan
    source_ref: Mapped[str | None] = mapped_column(String(100), nullable=True)  # the job's id in Jaryan
    text_hash: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    raw_text: Mapped[str] = mapped_column(Text, nullable=False)
    requirements: Mapped[list[dict[str, Any]]] = mapped_column(JSONB, nullable=False, default=list)
