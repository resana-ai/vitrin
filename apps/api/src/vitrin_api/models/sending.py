"""A résumé the person sent to somebody by e-mail."""

import uuid

from py_common.db.base import RecordModel
from sqlalchemy import ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column


class Sending(RecordModel):
    __tablename__ = "sendings"

    owner_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    resume_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("resumes.id", ondelete="CASCADE"), index=True, nullable=False
    )
    link_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("share_links.id", ondelete="SET NULL"), index=True, nullable=True
    )
    version_no: Mapped[int] = mapped_column(Integer, nullable=False)
    recipient: Mapped[str] = mapped_column(String(320), nullable=False)
    subject: Mapped[str] = mapped_column(String(200), nullable=False)
    request_tag: Mapped[str | None] = mapped_column(String(64), nullable=True)
    message_id: Mapped[str | None] = mapped_column(String(100), nullable=True)  # in Core
    status: Mapped[str] = mapped_column(String(20), nullable=False)  # sending, then what Core says
