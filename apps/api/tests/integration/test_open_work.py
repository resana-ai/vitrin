"""One refusal, one broken row or an outage holds up nobody else, and nothing is lost. Every call to Core goes through
the real client, so its refusals arrive as they do in production.
"""

import json
from typing import Any

import anyio
import pytest
from aiokafka.errors import KafkaTimeoutError, MessageSizeTooLargeError
from api_doubles import FakeCore, auth, make_resume
from httpx import AsyncClient
from model_double import ScriptedModel
from structlog.testing import capture_logs
from test_events import event, fill  # type: ignore[import-not-found]
from vitrin_api import consumer, open_work, relay

pytestmark = pytest.mark.integration
DELETE = {
    "dsr_id": "dsr_1",
    "kind": "delete",
    "products": ["vitrin"],
    "subject": {"user_id": "usr_sara"},
}


class Broken:
    """Kafka that fails for one record only."""

    def __init__(self, key: str, error: Exception | None) -> None:
        self.key, self.error = key, error
        self.sent: list[str] = []

    async def send_and_wait(
        self, topic: str, value: bytes, *, key: bytes, headers: list[tuple[str, bytes]]
    ) -> None:
        if key.decode() == self.key and self.error:
            raise self.error
        self.sent.append(f"{key.decode()} {json.loads(value)['id']}")


async def receive(sessions: Any, raw: bytes) -> None:
    assert await consumer.handle_until_done(sessions, raw, anyio.Event()) is True


def due_now(sql: Any) -> None:
    sql("UPDATE open_work SET next_try_at = now()")
    sql("UPDATE outbox_events SET retry_at = now() WHERE retry_at IS NOT NULL")


@pytest.mark.parametrize("error", [MessageSizeTooLargeError(), KafkaTimeoutError()])
async def test_one_broken_event_holds_only_its_own_record(
    api: AsyncClient, model: ScriptedModel, sessions: Any, sql: Any, error: Exception
) -> None:
    await fill(api, model)
    await api.post("/v1/pages/publish", json={"publish": False})
    order = "SELECT aggregate_id, payload::jsonb->>'id' FROM outbox_events ORDER BY created_at, id"
    every = [f"{a} {b}" for a, b in sql(order).all()]
    key = max((e.split()[0] for e in every), key=lambda k: sum(e.startswith(k) for e in every))
    mine, others = (
        [e for e in every if e.startswith(key)],
        [e for e in every if not e.startswith(key)],
    )
    assert len(mine) > 1
    assert others
    kafka = Broken(key, error)
    for _ in range(3):
        await relay.relay_once(sessions, kafka)
    assert kafka.sent == others
    kafka.error = None
    due_now(sql)
    await relay.relay_once(sessions, kafka)
    refused = sql(
        "SELECT count(*) FROM outbox_events WHERE refused_at IS NOT NULL AND error IS NOT NULL"
    ).scalar()
    if isinstance(error, KafkaTimeoutError):
        assert kafka.sent[len(others) :] == mine
        assert refused == 0
    else:
        assert refused == len(mine)
    assert f'vitrin_outbox_events{{state="refused"}} {refused}' in (await api.get("/metrics")).text


@pytest.mark.parametrize("status", [403, 404, 422, 503])
async def test_a_deletion_stays_open_with_an_alarm_and_others_go_on(
    api: AsyncClient, model: ScriptedModel, core: FakeCore, sessions: Any, sql: Any, status: int
) -> None:
    await fill(api, model)
    await make_resume(api, headers=auth("usr_reza"))
    # Core's 404 for a file means that it is gone; for the answer it is a refusal
    path = f"/files/{next(iter(core.files))}" if status != 404 else "/dsr/dsr_1/result"
    core.replies[path] = (status, {"code": "refused"})
    with capture_logs() as logs:
        await receive(sessions, event("core.dsr.requested", DELETE))
    assert [line["log_level"] for line in logs if line["event"] == "open_work"] == ["error"]
    await receive(sessions, event("core.user.deleted", {"user_id": "usr_reza"}, "evt_2"))
    assert sql("SELECT count(*) FROM resumes WHERE owner_id = 'usr_reza'").scalar() == 0
    due_now(sql)
    with capture_logs() as logs:
        assert await open_work.retry_next(sessions, consumer.handle) is True
    assert "open_work_still_open" in [line["event"] for line in logs]
    [(kind, refused_at)] = sql("SELECT kind, refused_at FROM open_work").all()
    assert (kind, refused_at) == ("result" if status == 404 else "event", None)
    sql("UPDATE open_work SET created_at = now() - interval '10 minutes'")
    page = (await api.get("/metrics")).text
    kind = "privacy" if status == 404 else "deletion"
    assert f'vitrin_open_work{{kind="{kind}",state="waiting"}} 1' in page
    assert int(page.split("\nvitrin_oldest_waiting_seconds ")[1].split()[0]) >= 600
    left = sql("SELECT count(*) FROM resumes WHERE owner_id = 'usr_sara'").scalar()
    assert (left == 0) is (status == 404)
    core.replies.clear()
    due_now(sql)
    await open_work.retry_next(sessions, consumer.handle)
    assert (
        sql("SELECT count(*) FROM resumes").scalar()
        == sql("SELECT count(*) FROM open_work").scalar()
        == 0
    )
    assert core.named("/dsr/dsr_1/result")[-1]["summary"]["records"]["resumes"] >= 1


async def test_a_deletion_without_a_name_is_kept_too(
    sessions: Any, core: FakeCore, sql: Any
) -> None:
    await receive(sessions, event("core.user.deleted", {}))
    assert sql("SELECT error, refused_at FROM open_work").all() == [("KeyError", None)]


async def test_a_notice_waits_for_core_and_a_refused_one_is_set_aside(
    api: AsyncClient, sessions: Any, core: FakeCore, sql: Any
) -> None:
    def notice(who: str) -> dict[str, Any]:
        words = {"fa": "پیام", "en": "Message"}
        return {
            "user_id": who,
            "kind": "k",
            "title": words,
            "body": words,
            "link": "https://x.test",
            "key": f"k-{who}",
        }

    core.down.add("/notifications")
    assert await open_work.notify(sessions, **notice("usr_sara")) is False
    core.down.clear()
    core.replies["/notifications"] = (403, {"code": "refused"})
    assert await open_work.notify(sessions, **notice("usr_reza")) is False
    core.replies.clear()
    core.calls.clear()
    due_now(sql)
    while await open_work.retry_next(sessions, consumer.handle):
        pass
    assert [n["user_ids"] for n in core.named("/notifications")] == [["usr_sara"]]
    [(body, error)] = sql("SELECT body, error FROM open_work WHERE refused_at IS NOT NULL").all()
    assert body["user_id"] == "usr_reza"
    assert "403" in error
    assert 'vitrin_open_work{kind="notice",state="refused"} 1' in (await api.get("/metrics")).text
    await receive(sessions, event("core.user.deleted", {"user_id": "usr_reza"}))
    assert sql("SELECT count(*) FROM open_work").scalar() == 0
