"""Badges and credentials the person earned in other Resana products."""

from py_common.db.base import RecordModel
from sqlalchemy import Boolean, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column


class Badge(RecordModel):
    """Known from Tavan's and Tik's events; on the public page only when the person shows it."""

    __tablename__ = "badges"

    owner_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    source: Mapped[str] = mapped_column(String(20), nullable=False)  # tavan, tik
    ref: Mapped[str] = mapped_column(String(100), nullable=False)  # its id in that product
    kind: Mapped[str | None] = mapped_column(String(100), nullable=True)
    url: Mapped[str | None] = mapped_column(String(500), nullable=True)  # where it can be checked
    revoked: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    shown: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    __table_args__ = (UniqueConstraint("source", "ref", name="uq_badge_ref"),)
