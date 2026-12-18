"""Vitrin's own events, written in the transaction of the change they announce (``events.py``, ``relay.py``)."""

import uuid
from typing import Any

from py_common.events.outbox import record_outbox_event
from sqlalchemy.ext.asyncio import AsyncSession

from vitrin_api.events import make_event, topic_of

PUBLISHED = ("vitrin.resume.created", "vitrin.resume.exported", "vitrin.page.published", "vitrin.page.unpublished")


def publish(session: AsyncSession, type_: str, id_: uuid.UUID, data: dict[str, Any]) -> None:
    if type_ not in PUBLISHED:
        raise ValueError(f"{type_} is not in the manifest")
    subject = f"{type_.split('.')[1]}/{id_}"
    event = make_event(type_, subject=subject, data=data, source="vitrin/vitrin-api")
    record_outbox_event(session, topic_of(type_), event)
