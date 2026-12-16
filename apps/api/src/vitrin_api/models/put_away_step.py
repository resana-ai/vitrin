"""A next step the person said is not useful."""

from py_common.db.base import RecordModel
from sqlalchemy import String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column


class PutAwayStep(RecordModel):
    """``key`` names the step and the record it was about; the same step about another record is still offered."""

    __tablename__ = "put_away_steps"
    __table_args__ = (UniqueConstraint("owner_id", "key", name="uq_put_away_step"),)

    owner_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    key: Mapped[str] = mapped_column(String(120), nullable=False)
