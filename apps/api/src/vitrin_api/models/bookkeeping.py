"""Rows that keep an event or a proof of work from counting twice."""

from datetime import datetime
from typing import Any

from py_common.db.base import Base
from sqlalchemy import BigInteger, DateTime, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column


class ProcessedEvent(Base):
    __tablename__ = "processed_events"

    id: Mapped[str] = mapped_column(String(200), primary_key=True)
    processed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), index=True
    )


class UsedChallenge(Base):
    __tablename__ = "used_challenges"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)


class RateWindow(Base):
    """How often something was done in one span of time, counted for all replicas together."""

    __tablename__ = "rate_windows"

    key: Mapped[str] = mapped_column(String(64), primary_key=True)  # a hash: it names nobody
    number: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    count: Mapped[int] = mapped_column(Integer, nullable=False)
    ends_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)


class AgentCall(Base):
    """A call of a tool that changes something, so that it acts once. See ``mcp/once.py``."""

    __tablename__ = "agent_calls"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)  # a hash of the person and the key
    owner_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    call: Mapped[str] = mapped_column(String(64), nullable=False)  # a hash of the tool and its values
    answer: Mapped[str | None] = mapped_column(Text)  # locked with the key; empty while it is not known
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), index=True
    )


class OpenWork(Base):
    """Something owed that could not be done yet. See ``open_work``."""

    __tablename__ = "open_work"

    id: Mapped[str] = mapped_column(String(200), primary_key=True)
    kind: Mapped[str] = mapped_column(String(16), nullable=False)  # event | result | notice | usage
    body: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False)
    attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    next_try_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), index=True
    )
    refused_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    error: Mapped[str | None] = mapped_column(String(200), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
