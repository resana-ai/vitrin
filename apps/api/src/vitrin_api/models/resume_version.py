"""SQLAlchemy model for immutable resume version snapshots."""

import uuid
from datetime import UTC, datetime
from typing import Any

from py_common.db.base import Base
from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship


class ResumeVersion(Base):
    """Immutable snapshot of a resume's structured content."""

    __tablename__ = "resume_versions"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    resume_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("resumes.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    version_no: Mapped[int] = mapped_column(Integer, nullable=False)
    content: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False)
    created_by: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="user",
    )
    label: Mapped[str | None] = mapped_column(String(100), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        default=lambda: datetime.now(UTC),
    )

    # Relationships
    resume = relationship("Resume", back_populates="versions")

    __table_args__ = (
        UniqueConstraint("resume_id", "version_no", name="uq_resume_version_no"),
        CheckConstraint(
            "created_by IN ('user', 'import', 'ai_accepted', 'mcp')",
            name="chk_version_created_by",
        ),
    )
