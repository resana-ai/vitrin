"""SQLAlchemy model for visitor contact messages received via public page."""

import uuid

from py_common.db.base import RecordModel
from sqlalchemy import Float, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column


class PageMessage(RecordModel):
    """A message a visitor left; the contact is kept so that the owner can answer."""

    __tablename__ = "page_messages"

    page_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("pages.id", ondelete="CASCADE"), index=True, nullable=False
    )
    sender_name: Mapped[str] = mapped_column(String(100), nullable=False)
    sender_contact: Mapped[str] = mapped_column(String(100), nullable=False)
    sender_contact_hash: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    spam_score: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="new"
    )  # new, read, archived, spam
