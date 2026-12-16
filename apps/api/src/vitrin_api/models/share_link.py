"""SQLAlchemy model for secure expiring share links."""

import uuid
from datetime import datetime

from py_common.db.base import RecordModel
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column


class ShareLink(RecordModel):
    """Temporary or versioned public share links with expiration."""

    __tablename__ = "share_links"

    owner_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    resume_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("resumes.id", ondelete="CASCADE"), index=True, nullable=False
    )
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    mode: Mapped[str] = mapped_column(String(20), nullable=False, default="latest")  # latest, fixed_version
    fixed_version_no: Mapped[int | None] = mapped_column(Integer, nullable=True)
    purpose: Mapped[str | None] = mapped_column(String(100), nullable=True)
    allow_download: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    # an address the person chose; it can be guessed, so it always has a password
    slug: Mapped[str | None] = mapped_column(String(40), unique=True, nullable=True)
    password_hash: Mapped[str | None] = mapped_column(String(200), nullable=True)
    failed_tries: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    locked_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    show_contacts: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    allow_comments: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    # the name and headline may appear in a messenger's preview of the link
    card: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    # made for a résumé sent by e-mail; those have a daily limit of their own
    by_mail: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    view_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    download_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    last_viewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
