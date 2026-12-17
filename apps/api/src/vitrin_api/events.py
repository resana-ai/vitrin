"""CloudEvents between Vitrin and the rest of Resana: ids and statuses only, never personal data."""

import json
import uuid
from datetime import UTC, datetime
from typing import Any

PRODUCT = "vitrin"
# the same list Core refuses (resana_core.kit.events.FORBIDDEN_DATA_KEYS)
FORBIDDEN = frozenset(
    "name full_name first_name last_name email phone mobile address answers resume resume_text body note score "
    "match_score band compensation salary_offer amount_offered rating evidence".split()
)


def _check(value: Any, path: str = "") -> None:
    if isinstance(value, dict):
        for key, inner in value.items():
            if key in FORBIDDEN:
                raise ValueError(f"personal field {path}{key} in event data")
            _check(inner, f"{path}{key}.")
    elif isinstance(value, list):
        for item in value:
            _check(item, path)


def make_event(type_: str, *, subject: str, data: dict[str, Any], source: str, org_id: str | None = None) -> dict[str, Any]:
    if len(type_.split(".")) != 3 or not type_.startswith(f"{PRODUCT}."):
        raise ValueError(f"event type must be {PRODUCT}.<noun>.<verb>: {type_}")
    _check(data)
    event = {
        "specversion": "1.0",
        "id": f"evt_{uuid.uuid4().hex}",
        "source": source,
        "type": type_,
        "subject": subject,
        "time": datetime.now(UTC).isoformat().replace("+00:00", "Z"),
        "datacontenttype": "application/json",
        "data": data,
    }
    if org_id:
        event["tenantid"] = org_id
    return event


def topic_of(event_type: str) -> str:
    return event_type.rsplit(".", 1)[0]


def loads(raw: bytes) -> dict[str, Any]:
    event = json.loads(raw)
    if not isinstance(event, dict) or event.get("specversion") != "1.0" or not event.get("id") or not event.get("type"):
        raise ValueError("not a CloudEvents 1.0 event")
    return event
