"""A product identifier may occupy exactly one route component."""

import re
from urllib.parse import quote
from uuid import UUID

_ALLOWED = re.compile(r"[A-Za-z0-9_.:-]+")


def route_value(field: str, value: object) -> str:
    """Reject invalid identifiers before any request or review. Do not log the supplied value."""
    if isinstance(value, (str, UUID)) or type(value) is int:
        text = str(value)
        if _ALLOWED.fullmatch(text) and text not in {".", ".."}:
            return quote(text, safe="")
    raise ValueError(f"invalid: {field}: expected one identifier")
