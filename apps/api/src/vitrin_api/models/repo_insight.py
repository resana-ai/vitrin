"""SQLAlchemy model for GitHub repository insights and evidence."""

import uuid
from typing import Any

from py_common.db.base import Base
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    ForeignKey,
    Integer,
    String,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column


class RepoInsight(Base):
    """Stores structural analysis and authored commit metrics of a candidate GitHub repo."""

    __tablename__ = "repo_insights"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    import_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("import_tasks.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    repo: Mapped[str] = mapped_column(String(255), nullable=False)
    visibility: Mapped[str] = mapped_column(String(20), nullable=False, default="public")
    languages: Mapped[list[str]] = mapped_column(ARRAY(String), nullable=False, default=list)
    stack: Mapped[list[str]] = mapped_column(ARRAY(String), nullable=False, default=list)
    own_commits: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    summary_draft: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False)
    evidence_urls: Mapped[list[str]] = mapped_column(ARRAY(String), nullable=False, default=list)
    accepted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    __table_args__ = (
        CheckConstraint("visibility IN ('public', 'private')", name="chk_repo_visibility"),
    )
