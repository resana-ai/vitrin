"""Messages from visitors of a public page: proof of work, a spam score and daily limits."""

import hashlib
import hmac
import os
import secrets
import time
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any, ClassVar

import structlog
from py_common.errors import ValidationException, problem
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession
from vitrin_ai.lexicon import DIGITS

from vitrin_api import open_work, urls
from vitrin_api.db import database
from vitrin_api.models import Page, PageMessage, UsedChallenge

log = structlog.get_logger()

DIFFICULTY = 4
PER_SENDER_A_DAY = 5
PER_PAGE_A_DAY = 50


def contact_hash(contact: str) -> str:
    """One hash per address or number, however it was typed (``+98 912…`` and ``0912…`` are the same)."""
    key = contact.translate(DIGITS).strip().lower()
    if "@" not in key and len(digits := "".join(c for c in key if c.isdigit())) >= 8:
        key = digits[-10:]
    return hashlib.sha256(key.encode()).hexdigest()


class PoWCaptchaService:
    """Signed challenges, so any server of the deployment can check one it did not give out."""

    def __init__(self, secret: bytes, expiry_seconds: int = 300) -> None:
        self._secret, self.expiry_seconds = secret, expiry_seconds

    def _sign(self, body: str) -> str:
        return hmac.new(self._secret, body.encode(), hashlib.sha256).hexdigest()[:32]

    def generate_challenge(self, difficulty: int = DIFFICULTY, audience: str = "") -> dict[str, Any]:
        expires = int(time.time()) + self.expiry_seconds
        body = f"{difficulty}.{expires}.{secrets.token_hex(12)}"
        return {
            "challenge": f"{body}.{self._sign(f'{audience}:{body}')}",
            "difficulty": difficulty,
            "expires_at": expires,
        }

    def verify_solution(self, challenge: str, nonce: int, difficulty: int = DIFFICULTY, audience: str = "") -> bool:
        body, _, signature = challenge.rpartition(".")
        parts = body.split(".")
        if len(parts) != 3 or not challenge.isascii():
            return False
        if not hmac.compare_digest(signature, self._sign(f"{audience}:{body}")):
            return False
        if parts[0] != str(difficulty) or int(parts[1]) < time.time():
            return False
        return hashlib.sha256(f"{challenge}:{nonce}".encode()).hexdigest().startswith("0" * difficulty)


def challenges() -> PoWCaptchaService:
    """The key comes from the one secret this service already has; without it nothing can be signed."""
    secret = os.environ.get("CORE_CLIENT_SECRET", "")
    if not secret:
        raise problem(503, "contact-unavailable", "Messages cannot be sent right now")
    return PoWCaptchaService(hashlib.sha256(b"vitrin contact challenge\0" + secret.encode()).digest())


class SpamFilterService:
    """Evaluates spam score (0.0 to 1.0) on visitor messages."""

    SUSPICIOUS_KEYWORDS: ClassVar[list[str]] = ["casino", "crypto", "free money", "seo ranking", "loan offer", "viagra"]

    def compute_spam_score(self, message: str, sender_name: str) -> float:
        lower = message.lower()
        score = 0.4 * sum(1 for keyword in self.SUSPICIOUS_KEYWORDS if keyword in lower)
        links = lower.count("http://") + lower.count("https://")
        score += 0.5 if links > 2 else 0.2 if links else 0.0
        if len(sender_name.strip()) < 2:
            score += 0.3
        return min(1.0, round(score, 2))


async def spend(session: AsyncSession, challenge: str, nonce: int, audience: str) -> None:
    """A visitor's proof of work counts once, and only for what it was given out for."""
    if not challenges().verify_solution(challenge, nonce, audience=audience):
        raise ValidationException("The check has expired or is wrong. Try again.")
    used = await session.execute(
        insert(UsedChallenge)
        .values(
            id=hashlib.sha256(challenge.encode()).hexdigest(), expires_at=datetime.now(UTC) + timedelta(minutes=10)
        )
        .on_conflict_do_nothing()
        .returning(UsedChallenge.id)
    )
    if used.scalar_one_or_none() is None:
        raise ValidationException("The check was already used. Try again.")


async def leave_message(
    session: AsyncSession, page: Page, *, name: str, contact: str, message: str, challenge: str, nonce: int
) -> PageMessage:
    await spend(session, challenge, nonce, page.username)
    sender = contact_hash(contact)
    today = (PageMessage.page_id == page.id, PageMessage.created_at > datetime.now(UTC) - timedelta(days=1))
    count = select(func.count()).select_from(PageMessage).where(*today)
    from_sender = await session.scalar(count.where(PageMessage.sender_contact_hash == sender)) or 0
    if from_sender >= PER_SENDER_A_DAY or (await session.scalar(count) or 0) >= PER_PAGE_A_DAY:
        raise problem(429, "too-many-messages", "This page has received too many messages today")

    score = SpamFilterService().compute_spam_score(message, name)
    row = PageMessage(
        id=uuid.uuid4(),
        page_id=page.id,
        sender_name=name.strip(),
        sender_contact=contact.strip(),
        sender_contact_hash=sender,
        message=message,
        spam_score=score,
        status="spam" if score >= 0.7 else "new",
    )
    session.add(row)
    await session.commit()
    if row.status == "new":
        await _tell_owner(page, row)
    return row


async def _tell_owner(page: Page, row: PageMessage) -> None:
    """The message waits in the inbox either way; the notice carries nothing of what it says."""
    await open_work.notify(
        database().session_factory,
        user_id=page.owner_id,
        kind="vitrin-page-message",
        title={"fa": "پیام جدید از صفحهٔ ویترین", "en": "New message from your Vitrin page"},
        body={"fa": "یک بازدیدکننده برایتان پیام گذاشته است.", "en": "A visitor left you a message."},
        link=urls.web("/page"),
        key=f"vitrin-page-message-{row.id}",
    )
