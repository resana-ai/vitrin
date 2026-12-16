"""Longer work for a model, done by ``vitrin_api.worker`` while the person looks at its progress."""

from datetime import datetime
from typing import Any
from uuid import UUID

from py_common.db.base import RecordModel
from sqlalchemy import CheckConstraint, DateTime, Index, Integer, String, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column


class AiJob(RecordModel):
    """What comes of a tailoring or a letter has this row's id, so doing it twice makes one."""

    __tablename__ = "ai_jobs"

    owner_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    org_id: Mapped[str | None] = mapped_column(String(64), nullable=True)  # the workspace the person was in
    kind: Mapped[str] = mapped_column(String(20), nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="queued")
    input: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False)  # kept, so nobody types it again
    result: Mapped[dict[str, Any] | None] = mapped_column(JSONB, nullable=True)
    error: Mapped[str | None] = mapped_column(String(100), nullable=True)
    step: Mapped[str | None] = mapped_column(String(20), nullable=True)
    done: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    tries: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    attempt_id: Mapped[UUID | None] = mapped_column(nullable=True)
    seen_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)  # last sign of its worker

    __table_args__ = (
        CheckConstraint("kind IN ('tailor', 'letter', 'story', 'import')", name="chk_ai_job_kind"),
        CheckConstraint("status IN ('queued', 'running', 'done', 'failed', 'cancelled')", name="chk_ai_job_status"),
        Index("ix_ai_jobs_open", "created_at", postgresql_where=text("status IN ('queued', 'running')")),
    )
