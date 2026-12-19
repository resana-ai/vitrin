"""In-service PII Masking utility for Vitrin AI calls.

Authoritative source: docs/rules/shared-ai-architecture.md
Performs client-side PII sanitization before sending messages to the AI gateway of Resana Core.
Resumes contain sensitive data (names, IDs, phones, addresses, emails, financial details).
"""

from __future__ import annotations

import re
from typing import Any

# Regex patterns for Iranian identifiers and common PII
RE_EMAIL = re.compile(
    r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b"
)
RE_PHONE = re.compile(
    r"(?:\+98|0098|98|0)?9\d{9}\b"
)
RE_NATIONAL_ID = re.compile(
    r"\b(?:\d{10}|\d{3}[-\s]?\d{6}[-\s]?\d{1})\b"
)
RE_CARD = re.compile(
    r"\b(?:\d{4}[-\s]?){3}\d{4}\b"
)
RE_SHEBA = re.compile(
    r"\b(?:IR)?\d{24}\b",
    re.IGNORECASE,
)
RE_PAYMENT_OR_SOCIAL_LINKS = re.compile(
    r"\b(?:https?://)?(?:www\.)?(?:zarinpal\.com|idpay\.ir|t\.me|wa\.me|instagram\.com)/\S+\b",
    re.IGNORECASE,
)

PERSIAN_TO_ASCII_DIGITS = str.maketrans(
    "۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩",
    "01234567890123456789",
)


def to_ascii_digits(text: str) -> str:
    """Normalize Persian and Arabic digits to ASCII digits."""
    return text.translate(PERSIAN_TO_ASCII_DIGITS)


class PIIMasker:
    """Sanitizes sensitive personal identifiers from resume data before forwarding to AI models."""

    def __init__(self, mask_types: list[str] | None = None, enabled: bool = True) -> None:
        self.enabled = enabled
        self.mask_types = set(
            mask_types
            or ["iran_mobile", "iran_national_id", "iban", "email", "payment_link"]
        )

    def mask_text(self, text: str) -> str:
        """Apply active mask types to text."""
        if not self.enabled or not text:
            return text

        result = text
        normalized = to_ascii_digits(text)

        # 1. Emails
        if "email" in self.mask_types:
            for match in RE_EMAIL.finditer(text):
                result = result.replace(match.group(), "[EMAIL_MASKED]")

        # 2. Payment links & Bank cards
        if "payment_link" in self.mask_types:
            for match in RE_PAYMENT_OR_SOCIAL_LINKS.finditer(text):
                result = result.replace(match.group(), "[PAYMENT_LINK_MASKED]")

            for match in RE_CARD.finditer(normalized):
                digits = re.sub(r"\D", "", match.group())
                if len(digits) == 16:
                    start, end = match.span()
                    raw_in_orig = text[start:end]
                    if raw_in_orig in result:
                        result = result.replace(raw_in_orig, "[CARD_MASKED]")

        # 3. Sheba / IBAN
        if "iban" in self.mask_types:
            for match in RE_SHEBA.finditer(normalized):
                val = match.group()
                digits = re.sub(r"\D", "", val)
                if len(digits) == 24 or (val.upper().startswith("IR") and len(digits) == 24):
                    start, end = match.span()
                    raw_in_orig = text[start:end]
                    if raw_in_orig in result:
                        result = result.replace(raw_in_orig, "[IBAN_MASKED]")

        # 4. Mobile
        if "iran_mobile" in self.mask_types:
            for match in RE_PHONE.finditer(normalized):
                start, end = match.span()
                raw_in_orig = text[start:end]
                if raw_in_orig in result:
                    result = result.replace(raw_in_orig, "[PHONE_MASKED]")

        # 5. National ID (10 digits)
        if "iran_national_id" in self.mask_types:
            for match in RE_NATIONAL_ID.finditer(normalized):
                digits = re.sub(r"\D", "", match.group())
                if len(digits) == 10:
                    start, end = match.span()
                    raw_in_orig = text[start:end]
                    if raw_in_orig in result:
                        result = result.replace(raw_in_orig, "[NATIONAL_ID_MASKED]")

        return result

    def mask_messages(self, messages: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """Sanitize PII across a list of chat completion messages."""
        if not self.enabled:
            return messages

        masked: list[dict[str, Any]] = []
        for msg in messages:
            new_msg = dict(msg)
            content = new_msg.get("content")
            if isinstance(content, str):
                new_msg["content"] = self.mask_text(content)
            elif isinstance(content, list):
                new_parts = []
                for part in content:
                    if isinstance(part, dict) and part.get("type") == "text":
                        new_part = dict(part)
                        new_part["text"] = self.mask_text(part.get("text", ""))
                        new_parts.append(new_part)
                    else:
                        new_parts.append(part)
                new_msg["content"] = new_parts
            masked.append(new_msg)
        return masked
