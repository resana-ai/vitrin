"""The later versions on a database that is in use: nothing is lost on the way up or down, and what waited while the
version changed is still sent, once.
"""

import json
from collections.abc import Callable, Iterator
from typing import Any

import anyio
import pytest
from alembic import command
from alembic.script import ScriptDirectory
from anyio import to_thread
from api_doubles import FakeCore, alembic_config
from httpx import AsyncClient
from model_double import ScriptedModel
from py_common.db.base import Base
from test_events import event, fill  # type: ignore[import-not-found]
from vitrin_api import consumer, open_work, relay
from vitrin_api.db import database

pytestmark = pytest.mark.integration
AGENT_CALLS, BEFORE = "a3b9d4c1f682", "f8d2c61e7a03"
Content = dict[str, list[dict[str, Any]]]


class Kafka:
    def __init__(self) -> None:
        self.sent: list[str] = []

    async def send_and_wait(
        self, topic: str, value: bytes, *, key: bytes, headers: list[tuple[str, bytes]]
    ) -> None:
        self.sent.append(json.loads(value)["id"])


async def go(direction: Callable[..., Any], revision: str) -> None:
    await database().engine.dispose()
    await to_thread.run_sync(direction, alembic_config(), revision)


def content(sql: Any) -> Content:
    """Every row of every table that all these versions have."""
    names = [name for name in Base.metadata.tables if name not in ("open_work", "agent_calls")]
    return {name: list(sql(f'SELECT to_jsonb(t) FROM "{name}" t').scalars()) for name in names}  # noqa: S608 - our own tables


def common(found: Content, like: Content) -> dict[str, list[str]]:
    """The rows with only the columns the other version has too."""
    return {
        name: sorted(
            json.dumps(
                {k: v for k, v in row.items() if not like[name] or k in like[name][0]},
                sort_keys=True,
            )
            for row in rows
        )
        for name, rows in found.items()
    }


@pytest.fixture
def back_to_head(sql: Any, sessions: Any) -> Iterator[None]:
    yield
    if sql("SELECT to_regclass('open_work')").scalar():
        sql("TRUNCATE open_work, outbox_events")
    command.upgrade(alembic_config(), "head")


async def test_a_database_in_use_goes_down_and_up_and_waiting_events_leave_once(
    api: AsyncClient, model: ScriptedModel, sessions: Any, sql: Any, back_to_head: None
) -> None:
    await fill(api, model)
    first = Kafka()
    await relay.relay_once(sessions, first)
    assert first.sent
    await api.post("/v1/pages/publish", json={"publish": False})
    before = content(sql)
    for revision in (AGENT_CALLS, BEFORE):
        await go(command.downgrade, revision)
        now = content(sql)
        assert common(now, before) == common(before, now)
    for revision in (AGENT_CALLS, "head"):
        await go(command.upgrade, revision)
        now = content(sql)
        assert common(now, before) == common(before, now)
    waiting = [
        json.loads(row["payload"])["id"]
        for row in now["outbox_events"]
        if row["published_at"] is None
    ]
    assert waiting
    kafka = Kafka()
    for _ in range(3):
        await relay.relay_once(sessions, kafka)
    assert sorted(kafka.sent) == sorted(waiting)
    assert not set(kafka.sent) & set(first.sent)


async def test_going_down_stops_while_a_deletion_is_open(
    core: FakeCore, sessions: Any, sql: Any, back_to_head: None
) -> None:
    asked = {
        "dsr_id": "dsr_1",
        "kind": "delete",
        "products": ["vitrin"],
        "subject": {"user_id": "usr_sara"},
    }
    core.replies["/dsr/dsr_1/result"] = (503, {"code": "refused"})
    assert (
        await consumer.handle_until_done(
            sessions, event("core.dsr.requested", asked), anyio.Event()
        )
        is True
    )
    head = ScriptDirectory.from_config(alembic_config()).get_current_head()
    assert head is not None
    assert sql("SELECT version_num FROM alembic_version").scalar() == head
    with pytest.raises(RuntimeError, match="open rows"):
        await go(command.downgrade, AGENT_CALLS)
    # Refusing this step must also roll back every later migration in the batch.
    assert sql("SELECT version_num FROM alembic_version").scalar() == head
    core.replies.clear()
    sql("UPDATE open_work SET next_try_at = now()")
    await open_work.retry_next(sessions, consumer.handle)
    assert sql("SELECT count(*) FROM open_work").scalar() == 0
    await go(command.downgrade, AGENT_CALLS)
