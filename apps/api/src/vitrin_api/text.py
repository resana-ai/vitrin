"""Reading résumé content, whose texts are a plain string or ``{"fa": …, "en": …}``."""

import re
import unicodedata
from typing import Any

_EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
_PHONE = re.compile(r"(?<![\w-])(?:\+|00)?[\d۰-۹٠-٩](?:[\s()-]{0,2}[\d۰-۹٠-٩]){8,14}(?![\w-])")


def localized(value: Any, language: str) -> str:
    """``value`` in ``language``, else in the other one."""
    if isinstance(value, dict):
        return str(value.get(language) or value.get("en") or value.get("fa") or "")
    return "" if value is None else str(value)


def without_contacts(text: str) -> str:
    """Email addresses and phone numbers written into a sentence do not reach the public page."""
    return _PHONE.sub("…", _EMAIL.sub("…", text))


_LETTERS = str.maketrans(
    {
        **dict.fromkeys("يىئ", "ی"),
        **dict.fromkeys("آأإٱ", "ا"),
        **dict.fromkeys("ۀةۂ", "ه"),
        "ك": "ک",
        "ؤ": "و",
        "ـ": None,
        **dict.fromkeys("\u200d\u200e\u200f\u00ad"),
        **{d: str(i) for i, d in enumerate("۰۱۲۳۴۵۶۷۸۹")},
        **{d: str(i) for i, d in enumerate("٠١٢٣٤٥٦٧٨٩")},
    }
)
_MARKS = re.compile(r"[\u064b-\u065f\u0670]")


def _spelled(text: str) -> str:
    folded = _MARKS.sub("", unicodedata.normalize("NFKC", text)).translate(_LETTERS)
    return re.sub(r"\s+", " ", folded).strip().lower()


def search_text(*texts: str | None) -> str:
    """What a list finds a row by: one spelling, with half-spaces both opened and closed."""
    plain = _spelled("\n".join(filter(None, texts)))
    opened, closed = plain.replace("\u200c", " "), plain.replace("\u200c", "")
    return opened if opened == closed else f"{opened} {closed}"


def search_words(query: str) -> list[str]:
    """Every one of them has to be somewhere in the search text."""
    return _spelled(query[:200]).replace("\u200c", " ").split()


def search_alphabet() -> tuple[str, str]:
    """A PostgreSQL translate pair using the keyboard rules for local search."""
    keep = [(chr(k), v) for k, v in _LETTERS.items() if v]
    remove = "".join(chr(k) for k, v in _LETTERS.items() if not v)
    marks = "".join(chr(k) for k in (*range(0x064B, 0x0660), 0x0670))
    return (
        "".join(k for k, _ in keep) + remove + marks + "\u200c \t\n\r",
        "".join(v for _, v in keep),
    )
