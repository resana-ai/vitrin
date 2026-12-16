"""SQLAlchemy model for ATS & Quality Analysis."""

import uuid
from typing import Any

from py_common.db.base import RecordModel
from sqlalchemy import ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column


class Analysis(RecordModel):
    """ATS and resume quality analysis result."""

    __tablename__ = "analyses"

    owner_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    resume_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("resumes.id", ondelete="CASCADE"), index=True, nullable=False
    )
    version_no: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    rubric_version: Mapped[str] = mapped_column(String(40), nullable=False)
    score: Mapped[int] = mapped_column(Integer, nullable=False)  # 0 to 100
    category_scores: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)
    findings: Mapped[list[dict[str, Any]]] = mapped_column(JSONB, nullable=False, default=list)
