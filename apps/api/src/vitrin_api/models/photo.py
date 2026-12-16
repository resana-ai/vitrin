"""A portrait for a résumé."""

from py_common.db.base import RecordModel
from sqlalchemy import Integer, LargeBinary, String
from sqlalchemy.orm import Mapped, mapped_column


class Photo(RecordModel):
    """Drawn anew from the upload: a small JPEG that carries nothing but the picture."""

    __tablename__ = "photos"

    owner_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    width: Mapped[int] = mapped_column(Integer, nullable=False)
    height: Mapped[int] = mapped_column(Integer, nullable=False)
    jpeg: Mapped[bytes] = mapped_column(LargeBinary, nullable=False, deferred=True)
