"""SQLAlchemy model for Support Ticket."""

from datetime import datetime

from py_common.db.base import RecordModel
from sqlalchemy import DateTime, String, Text
from sqlalchemy.orm import Mapped, mapped_column


class SupportTicket(RecordModel):
    """Support and reporting tickets."""

    __tablename__ = "support_tickets"

    owner_id: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    category: Mapped[str] = mapped_column(String(50), nullable=False)
    subject: Mapped[str] = mapped_column(String(255), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(20), index=True, nullable=False, default="open")  # open, answered
    answer: Mapped[str | None] = mapped_column(Text, nullable=True)
    answered_by: Mapped[str | None] = mapped_column(String(64), nullable=True)
    answered_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
