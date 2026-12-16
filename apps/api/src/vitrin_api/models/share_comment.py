"""What a reader of a share link wrote about one line of the résumé."""

import uuid

from py_common.db.base import RecordModel
from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column


class ShareComment(RecordModel):
    """``proposal`` enters the résumé only when the person accepts it and the line still says ``quote``."""

    __tablename__ = "share_comments"

    owner_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)  # of the résumé
    link_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("share_links.id", ondelete="CASCADE"), index=True, nullable=False
    )
    resume_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("resumes.id", ondelete="CASCADE"), index=True, nullable=False
    )
    path: Mapped[str | None] = mapped_column(String(200), nullable=True)  # JSON Pointer; empty: about the whole
    quote: Mapped[str | None] = mapped_column(Text, nullable=True)
    author: Mapped[str] = mapped_column(String(60), nullable=False)
    text: Mapped[str] = mapped_column(Text, nullable=False, default="")
    proposal: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="open")  # open, accepted, closed
