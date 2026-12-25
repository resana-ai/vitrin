"""Outbox, relay, what Vitrin reads from others, erasure, retention, and the migration itself."""

import json
from pathlib import Path
from typing import Any

import anyio
import jsonschema
import pytest
import yaml
from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from api_doubles import JOB, FakeCore, alembic_config, auth, make_resume
from httpx import AsyncClient
from model_double import ScriptedModel
from py_common.db.base import Base
from sqlalchemy import create_engine, func, select, text
from vitrin_api import consumer, housekeeping, privacy, relay
from vitrin_api.core_client import CoreError
from vitrin_api.services.outbox import PUBLISHED

pytestmark = pytest.mark.integration
CONTRACTS = Path(__file__).resolve().parents[4] / "contracts/events"
MANIFEST = yaml.safe_load((Path(__file__).resolve().parents[4] / "deploy/resana/product.yaml").read_text())


class Broker:
    def __init__(self) -> None:
        self.sent: list[tuple[str, dict[str, Any]]] = []
        self.up = True

    async def send_and_wait(self, topic: str, value: bytes, *, key: bytes, headers: list[tuple[str, bytes]]) -> None:
        if not self.up:
            raise ConnectionError
        self.sent.append((topic, json.loads(value)))


def event(type_: str, data: dict[str, Any], id_: str = "evt_1") -> bytes:
    body = {"specversion": "1.0", "id": id_, "source": "core", "type": type_, "data": data}
    return json.dumps(body).encode()


async def fill(api: AsyncClient, model: ScriptedModel, username: str = "sara-a", **headers: Any) -> dict[str, Any]:
    """One row in every table a person can fill."""
    api.headers.update(headers.get("headers", {}))
    resume = await make_resume(api)
    rid = resume["id"]
    model.answers |= {
        "requirements": {"requirements": []},
        "rewrite": {"rewritten_text": "Built payment services."},
        "cover_letter": {"content": "I built payment services with Python."},
    }
    page = {"username": username, "resume_id": rid}
    ticket = {"email": "sara@example.com", "category": "bug", "subject": "s", "message": "m"}
    bullet = {"bullet_text": "Built payment services.", "resume_id": rid}
    link = (await api.post("/v1/share-links", json={"resume_id": rid})).json()
    for method, path, body in (
        ("POST", "/v1/facts", {"type": "skill", "payload": {"name": "Python"}}),
        ("POST", "/v1/glossary", {"fa": "رسانا", "en": "Resana"}),
        ("POST", "/v1/ai/analyze", {"resume_id": rid}),
        ("POST", "/v1/ai/rewrite", bullet),
        ("POST", "/v1/ai/tailor", {"master_id": rid, "job_text": JOB}),
        ("POST", "/v1/cover-letters", {"resume_id": rid, "job": {"text": JOB}}),
        ("POST", "/v1/exports", {"resume_id": rid, "format": "txt"}),
        ("POST", "/v1/support/tickets", ticket),
        ("PUT", "/v1/pages", page),
        ("POST", "/v1/pages/publish", {}),
    ):
        answer = await api.request(method, path, json=body)
        assert answer.is_success, (path, answer.text)
    assert (await api.post("/v1/imports", data={"kind": "text", "text": "I know Docker"})).status_code == 202
    return {"resume": rid, "token": link["token"]}


async def test_published_events_are_the_manifests(api: AsyncClient, model: ScriptedModel, sessions) -> None:
    await fill(api, model)
    await api.post("/v1/pages/publish", json={"publish": False})
    broker = Broker()
    broker.up = False
    with pytest.raises(ConnectionError):
        await relay.relay_once(sessions, broker)
    broker.up = True
    assert await relay.relay_once(sessions, broker) > 0
    assert await relay.relay_once(sessions, broker) == 0
    declared = MANIFEST["events"]["publishes"]
    types = {e["type"] for _, e in broker.sent}
    assert types == set(PUBLISHED) == set(declared)
    for topic, sent in broker.sent:
        assert sent["type"].startswith(topic + ".")
        assert "Sara" not in json.dumps(sent)
        assert "example.com" not in json.dumps(sent)
        jsonschema.validate(sent, json.loads((CONTRACTS / f"{sent['type']}.json").read_text()))
    assert {p.stem for p in CONTRACTS.glob("*.json")} == types
    assert set(consumer.SUBSCRIBED) == set(MANIFEST["events"]["consumes"])


def test_every_table_with_an_owner_is_erased() -> None:
    owned = {t.name for t in Base.metadata.sorted_tables if "owner_id" in t.columns}
    assert owned == {m.__tablename__ for m in privacy.OWNED}


@pytest.mark.parametrize("type_", ["core.dsr.requested", "core.user.deleted"])
async def test_erasure(api: AsyncClient, model: ScriptedModel, core: FakeCore, sessions, sql, type_: str) -> None:
    mine = await fill(api, model)
    await consumer.handle(
        sessions, event("tavan.badge.issued", {"badge_id": "b1", "user_id": "usr_sara", "achievement_id": "a"}, "evt_b")
    )
    kept = await make_resume(api, headers=auth("usr_reza"))
    assert core.files
    data = (
        {"dsr_id": "dsr_1", "kind": "delete", "products": ["vitrin"], "subject": {"user_id": "usr_sara"}}
        if type_ == "core.dsr.requested"
        else {"user_id": "usr_sara", "org_ids": []}
    )
    assert await consumer.handle(sessions, event(type_, data)) is True
    assert core.files == {}
    for model_ in privacy.OWNED:
        rows = select(func.count()).select_from(model_).where(model_.owner_id == "usr_sara")
        async with sessions() as session:
            count = await session.scalar(rows)
        assert count == 0, model_.__tablename__
    assert (await api.get("/v1/public/pages/sara-a")).status_code == 404
    assert (await api.get(f"/v1/public/share/{mine['token']}")).status_code == 404
    assert (await api.get("/v1/resumes")).json() == []
    assert (await api.get(f"/v1/resumes/{kept['id']}", headers=auth("usr_reza"))).status_code == 200
    unpublished = sql("SELECT payload FROM outbox_events WHERE payload LIKE '%page.unpublished%'").scalar()
    assert "account_deleted" in unpublished
    if type_ == "core.dsr.requested":
        result = core.named("/dsr/dsr_1/result")[0]
        assert (result["status"], result["summary"]["records"]["pages"]) == ("completed", 1)
    calls = len(core.calls)
    assert await consumer.handle(sessions, event(type_, data)) is False
    assert len(core.calls) == calls


async def test_erasure_waits_for_core_but_the_page_stops_first(
    api: AsyncClient, model: ScriptedModel, core: FakeCore, sessions, sql
) -> None:
    await fill(api, model)
    core.down.add("/files/")
    raw = event("core.user.deleted", {"user_id": "usr_sara"})
    with pytest.raises(CoreError):
        await consumer.handle(sessions, raw)
    assert (await api.get("/v1/public/pages/sara-a")).status_code == 410
    assert sql("SELECT count(*) FROM processed_events").scalar() == 0
    core.down.clear()
    assert await consumer.handle_until_done(sessions, raw, anyio.Event()) is True
    assert sql("SELECT count(*) FROM resumes").scalar() == 0


async def test_access_request(api: AsyncClient, model: ScriptedModel, core: FakeCore, sessions) -> None:
    await fill(api, model)
    core.files.clear()
    data = {"dsr_id": "dsr_2", "kind": "access", "products": ["vitrin"], "subject": {"user_id": "usr_sara"}}
    await consumer.handle(sessions, event("core.dsr.requested", data))
    (copy,) = core.files.values()
    assert b"Built payment services with Python and PostgreSQL" in copy
    assert b"token_hash" not in copy
    assert core.named("/dsr/dsr_2/result")[0]["export_file_id"] in core.files
    # a request for other products is not Vitrin's to answer
    other = {**data, "dsr_id": "dsr_3", "products": ["tik"]}
    await consumer.handle(sessions, event("core.dsr.requested", other, "evt_2"))
    assert core.named("/dsr/dsr_3") == []


async def test_badges_change_only_the_reviewed_page(api: AsyncClient, sessions) -> None:
    from vitrin_api.models import Badge

    async with sessions.begin() as db:
        db.add_all(
            Badge(source="tavan", owner_id="usr_sara", ref=f"course_{i}") for i in range(206)
        )

    path = "/v1/pages/badges"
    first = (await api.get(path)).json()
    last = (await api.get(path, params={"offset": 200})).json()
    assert len(first) == 200
    assert len(last) == 6
    a, b = first[0]["id"], last[-1]["id"]
    assert (await api.get(path, params={"badge_id": b})).json() == [last[-1]]
    assert (await api.get(path, params={"badge_id": b}, headers=auth("usr_reza"))).json() == []
    assert (await api.put(path, json={"shown": [b]})).status_code == 200
    reviewed = {"visible": [a], "previously_shown": [], "shown": [a]}
    assert (await api.patch(path, json=reviewed, headers=auth("usr_reza"))).status_code == 404
    assert (await api.patch(path, json=reviewed | {"shown": [b]})).status_code == 422
    assert (await api.patch(path, json=reviewed)).status_code == 200
    assert (await api.get(path)).json()[0]["shown"] is True
    assert (await api.get(path, params={"offset": 200})).json()[-1]["shown"] is True
    assert (await api.patch(path, json=reviewed | {"shown": []})).status_code == 409
    assert (
        await api.patch(path, json=reviewed | {"previously_shown": [a], "shown": []})
    ).status_code == 200
    assert (await api.get(path)).json()[0]["shown"] is False
    assert (await api.get(path, params={"offset": 200})).json()[-1]["shown"] is True


async def test_badges_show_only_when_chosen_and_valid(api: AsyncClient, model: ScriptedModel, sessions) -> None:
    await fill(api, model)
    issued = {"badge_id": "b1", "user_id": "usr_sara", "achievement_id": "a1", "verify_url": "https://tavan.test/b1"}
    await consumer.handle(sessions, event("tavan.badge.issued", issued, "evt_1"))
    public = "/v1/public/pages/sara-a"
    assert (await api.get(public)).json()["badges"] == []
    badge = (await api.get("/v1/pages/badges")).json()[0]["id"]
    stranger = await api.put("/v1/pages/badges", json={"shown": [badge]}, headers=auth("usr_reza"))
    assert stranger.status_code == 404
    assert (await api.put("/v1/pages/badges", json={"shown": [badge]})).json()[0]["shown"] is True
    assert (await api.get(public)).json()["badges"][0]["url"] == "https://tavan.test/b1"
    revoked = {"badge_id": "b1", "user_id": "usr_sara", "reason_code": "error"}
    await consumer.handle(sessions, event("tavan.badge.revoked", revoked, "evt_2"))
    assert (await api.get(public)).json()["badges"] == []
    # an old "issued" that arrives late changes nothing
    await consumer.handle(sessions, event("tavan.badge.issued", issued, "evt_3"))
    assert (await api.get("/v1/pages/badges")).json() == []
    assert await consumer.handle_until_done(sessions, b"not json", anyio.Event()) is True


async def test_housekeeping(api: AsyncClient, model: ScriptedModel, core: FakeCore, sessions, sql) -> None:
    mine = await fill(api, model)
    await api.delete(f"/v1/resumes/{mine['resume']}")
    assert (await housekeeping.run(sessions, model))["resumes"] == 0
    sql("UPDATE resumes SET deleted_at = now() - interval '31 days' WHERE deleted_at IS NOT NULL")
    done = await housekeeping.run(sessions, model)
    assert done["resumes"] == 1
    assert core.files == {}
    assert sql("SELECT count(*) FROM resumes WHERE kind = 'variant'").scalar() == 1


def test_the_models_and_the_migrated_schema_agree(migrated: str) -> None:
    engine = create_engine(migrated)
    with engine.connect() as connection:
        differences = compare_metadata(MigrationContext.configure(connection), Base.metadata)
    engine.dispose()
    assert differences == []


def test_the_migration_keeps_existing_rows(migrated: str) -> None:
    """Rows of the old schema, whose people were UUIDs, survive under the same id as text."""
    engine = create_engine(migrated, isolation_level="AUTOCOMMIT")
    owner = "11111111-1111-1111-1111-111111111111"
    with engine.connect() as connection:
        connection.execute(text("DROP SCHEMA public CASCADE"))
        connection.execute(text("CREATE SCHEMA public"))
        command.upgrade(alembic_config(), "6779ef7d8828")
        columns = connection.execute(
            text(
                "SELECT column_name, data_type FROM information_schema.columns "
                "WHERE table_name = 'resumes' AND is_nullable = 'NO' AND column_default IS NULL"
            )
        ).all()
        sample = {
            "uuid": f"'{owner}'",
            "integer": "1",
            "character varying": "'master'",
            "jsonb": "'[\"fa\"]'",
            "boolean": "false",
            "timestamp with time zone": "now()",
            "ARRAY": "'{fa}'",
        }
        names = ", ".join(c.column_name for c in columns)
        values = ", ".join(sample[c.data_type] for c in columns)
        connection.execute(text(f"INSERT INTO resumes ({names}) VALUES ({values})"))  # noqa: S608 - names from the schema
        command.upgrade(alembic_config(), "head")
        assert connection.execute(text("SELECT owner_id FROM resumes")).scalar() == owner
    engine.dispose()


@pytest.mark.parametrize("kind", ["access", "delete"])
async def test_privacy_address_checked_before_reading_or_removing_data(api: AsyncClient, core: FakeCore, sessions, kind):
    mine = await make_resume(api)
    before = list(core.calls)
    base = {"kind": kind, "subject": {"user_id": "usr_sara"}, "products": ["vitrin"]}
    for i, value in enumerate([None, True, False, 123, "", " ", "../other", "a/b", {"x": "y"}]):
        bad = {**base, "dsr_id": value}
        with pytest.raises(CoreError, match="dsr_id"):
            await consumer.handle(sessions, event("core.dsr.requested", bad, f"evt_bad_{i}"))
    bad = base
    with pytest.raises(CoreError, match="dsr_id"):
        await consumer.handle(sessions, event("core.dsr.requested", bad, "evt_missing"))
    for i, address in enumerate([[], ["tik"], None, "vitrin", ["vitrin", False]]):
        bad = {**base, "dsr_id": "dsrr_1", "products": address}
        await consumer.handle(sessions, event("core.dsr.requested", bad, f"evt_elsewhere_{i}"))
    assert core.calls == before
    assert not core.files
    assert (await api.get(f"/v1/resumes/{mine['id']}")).status_code == 200


async def test_account_deletion_requires_a_real_user_id(api: AsyncClient, core: FakeCore, sessions) -> None:
    # A previous coercion could turn a JSON boolean into this user's identifier.
    mine = await make_resume(api, headers=auth("True"))
    before = list(core.calls)
    for value in (None, True, False, 99, "", "x/y", ["other"]):
        with pytest.raises(CoreError, match="user_id"):
            await consumer.handle(sessions, event("core.user.deleted", {"user_id": value}))
    assert core.calls == before
    assert (await api.get(f"/v1/resumes/{mine['id']}", headers=auth("True"))).status_code == 200
