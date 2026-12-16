"""SQLAlchemy model for daily cookie-less page analytics."""

import uuid
from datetime import date
from typing import Any

from py_common.db.base import RecordModel
from sqlalchemy import Date, ForeignKey, Integer, LargeBinary, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column


class PageStatDaily(RecordModel):
    """Daily aggregated view stats using HyperLogLog for cookie-less unique visitor counting."""

    __tablename__ = "page_stats_daily"

    page_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("pages.id", ondelete="CASCADE"), index=True, nullable=False
    )
    stat_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    views_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    uniques_hll: Mapped[bytes | None] = mapped_column(LargeBinary, nullable=True)
    referrers: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)

    __table_args__ = (UniqueConstraint("page_id", "stat_date", name="uq_page_stat_day"),)
