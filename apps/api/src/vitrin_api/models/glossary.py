"""SQLAlchemy model for bilingual glossary terms."""

from py_common.db.base import RecordModel
from sqlalchemy import Boolean, String
from sqlalchemy.orm import Mapped, mapped_column


class GlossaryTerm(RecordModel):
    """Bilingual dictionary term for consistent translations (companies, titles, degrees)."""

    __tablename__ = "glossary_terms"

    owner_id: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)
    kind: Mapped[str] = mapped_column(
        String(50), nullable=False
    )  # company, university, title, name, term
    fa: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    en: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    is_system: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
