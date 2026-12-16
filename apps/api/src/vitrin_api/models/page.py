"""SQLAlchemy model for Public Showcase Page."""

import uuid
from datetime import datetime
from typing import Any

from py_common.db.base import RecordModel
from sqlalchemy import Boolean, DateTime, ForeignKey, String
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column


class Page(RecordModel):
    """Public professional showcase profile."""

    __tablename__ = "pages"

    owner_id: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    username: Mapped[str] = mapped_column(String(50), unique=True, index=True, nullable=False)
    status: Mapped[str] = mapped_column(
        String(20), index=True, nullable=False, default="draft"
    )  # draft, published, unlisted, unpublished, suspended
    indexable: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    resume_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("resumes.id", ondelete="SET NULL"), index=True, nullable=True
    )
    # what the public sees: later edits wait until the person publishes again
    published_version_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("resume_versions.id", ondelete="SET NULL"), index=True, nullable=True
    )
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    suspended_reason: Mapped[str | None] = mapped_column(String(500), nullable=True)
    theme: Mapped[str] = mapped_column(
        String(20), nullable=False, default="day"
    )  # day, night, dark-blue
    contact_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    config: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)
