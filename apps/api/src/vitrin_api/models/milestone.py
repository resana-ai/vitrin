"""A step of the person's learning plan that Masir said is finished."""

import uuid
from datetime import datetime

from py_common.db.base import RecordModel
from sqlalchemy import Boolean, DateTime, String
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column


class Milestone(RecordModel):
    """Known from Masir's event, which holds ids only. It becomes a fact when the person says so."""

    __tablename__ = "milestones"

    owner_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    roadmap_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), nullable=False)
    milestone_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), unique=True, nullable=False)
    skill_ids: Mapped[list[str]] = mapped_column(JSONB, nullable=False, default=list)
    finished_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    # the person added its skills to the facts, or put it away
    settled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
