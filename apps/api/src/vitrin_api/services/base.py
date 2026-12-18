"""A copy made for one job, and what changed since in the résumé it came from. Nothing moves without the person."""

import hashlib
import json
import uuid
from typing import Any

from py_common.errors import ValidationException, problem
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from vitrin_ai.lexicon import fold

from vitrin_api.models import Resume, ResumeVersion
from vitrin_api.services.resume_service import MORE_SECTIONS, SECTIONS, ResumeService
from vitrin_api.text import localized

_NAMES = ("position", "role", "title", "degree", "name", "language", "company", "organization", "institution", "issuer")
_BASICS = ("full_name", "headline", "summary", "contacts", "photo")


def _dump(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False, sort_keys=True)


def _same(a: Any, b: Any) -> bool:
    """Equal, whatever order the lines stand in: the copy puts those that answer the job first."""

    def level(row: Any) -> str:
        if isinstance(row, dict) and isinstance(row.get("highlights"), list):
            row = {**row, "highlights": sorted(map(_dump, row["highlights"]))}
        return _dump(row)

    return level(a) == level(b)


def _title(row: Any) -> str:
    if not isinstance(row, dict):
        return localized(row, "fa")
    return "، ".join(t for t in (localized(row.get(name), "fa") for name in _NAMES) if t)


def _keyed(rows: Any) -> dict[str, Any]:
    """Rows by what they are about, so that an entry is found again after it moved or its lines changed."""
    found: dict[str, Any] = {}
    for row in rows if isinstance(rows, list) else []:
        date = str(row.get("start_date") or "") if isinstance(row, dict) else ""
        found.setdefault(f"{fold(_title(row))}|{date}", row)
    return found


def offers(then: dict[str, Any], now: dict[str, Any], copy: dict[str, Any]) -> list[dict[str, Any]]:
    """What the base gained, changed or lost between ``then`` and ``now`` and the copy does not have yet.

    ``own`` says that the person also changed that place in the copy, so taking it over loses their words there.
    """
    out: list[dict[str, Any]] = []

    def offer(section: str, kind: str, title: str, before: Any, after: Any, *, own: bool, key: str) -> None:
        mark = hashlib.sha256(_dump([section, kind, key, after]).encode()).hexdigest()[:16]
        out.append(
            {"id": mark, "section": section, "kind": kind, "title": title, "before": before, "after": after}
            | {"own": own, "key": key}
        )

    old, new, mine = (c.get("basics") or {} for c in (then, now, copy))
    for name in _BASICS:
        a, b, c = old.get(name), new.get(name), mine.get(name)
        if not _same(a, b) and not _same(b, c):
            offer("basics", "change", name, c, b, own=not _same(a, c), key=name)
    for section in (*SECTIONS, *MORE_SECTIONS):
        a, b, c = (_keyed(content.get(section)) for content in (then, now, copy))
        for key, row in b.items():
            if key not in a and key not in c:
                offer(section, "add", _title(row), None, row, own=False, key=key)
            elif key in a and key in c and not _same(a[key], row) and not _same(row, c[key]):
                offer(section, "change", _title(row), c[key], row, own=not _same(a[key], c[key]), key=key)
        for key, row in a.items():
            if key not in b and key in c:
                offer(section, "remove", _title(row), c[key], None, own=not _same(row, c[key]), key=key)
    return out


def take(copy: dict[str, Any], chosen: list[dict[str, Any]]) -> dict[str, Any]:
    """The copy with the chosen changes in it. The order of its entries, made for the job, stays."""
    out: dict[str, Any] = json.loads(_dump(copy))
    for item in chosen:
        section, key = item["section"], item["key"]
        if section == "basics":
            out.setdefault("basics", {})[key] = item["after"]
            continue
        rows = list(out.get(section) or [])
        if item["kind"] == "add":
            out[section] = [*rows, item["after"]]
            continue
        old = _keyed(rows).get(key)
        at = next((i for i, row in enumerate(rows) if row is old), None)
        if at is None:
            continue
        rows[at : at + 1] = [] if item["kind"] == "remove" else [item["after"]]
        out[section] = rows
    return out


async def _three(
    session: AsyncSession, owner_id: str, resume_id: uuid.UUID
) -> tuple[Resume, ResumeVersion, Resume, ResumeVersion, ResumeVersion]:
    """``(copy, its version, base, the base when the copy was last level with it, the base now)``"""
    service = ResumeService(session)
    copy, version = await service.current(owner_id, resume_id)
    if copy.kind != "variant" or copy.parent_id is None:
        raise ValidationException("This résumé was not made from another one")
    base, now = await service.current(owner_id, copy.parent_id)
    known = (copy.target_job or {}).get("base_version_id")
    then = await session.get(ResumeVersion, uuid.UUID(known)) if known else None
    if then is None or then.resume_id != base.id:
        # copies made before the mark was kept: the base as it was at that moment
        then = await session.scalar(
            select(ResumeVersion)
            .where(ResumeVersion.resume_id == base.id, ResumeVersion.created_at <= copy.created_at)
            .order_by(ResumeVersion.version_no.desc())
            .limit(1)
        )
    return copy, version, base, then or now, now


async def compare(session: AsyncSession, owner_id: str, resume_id: uuid.UUID) -> dict[str, Any]:
    copy, version, base, then, now = await _three(session, owner_id, resume_id)
    return {
        "base": {"id": str(base.id), "title": base.title, "version_id": str(now.id), "version_no": now.version_no},
        "revision": copy.version,
        "offers": offers(then.content, now.content, version.content),
        "base_content": now.content,
        "content": version.content,
    }


async def settle(
    session: AsyncSession, owner_id: str, resume_id: uuid.UUID, *, base_version: uuid.UUID, take_ids: list[str], leave: bool,
    created_by: str = "user",
) -> dict[str, Any]:
    """Takes the chosen changes over. ``leave`` puts the rest away until the base changes again."""
    copy, version, _, then, now = await _three(session, owner_id, resume_id)
    if now.id != base_version:
        raise problem(409, "base-changed", "The base résumé was changed again. Look at the list once more")
    open_ = offers(then.content, now.content, version.content)
    chosen = [item for item in open_ if item["id"] in take_ids]
    if len(chosen) != len(set(take_ids)):
        raise problem(409, "base-changed", "The copy was changed meanwhile. Look at the list once more")
    if chosen:
        copy, version = await ResumeService(session).patch_resume(
            owner_id, resume_id, copy.version, {"content": take(version.content, chosen)}, created_by
        )
    if leave or len(chosen) == len(open_):
        copy.target_job = {**(copy.target_job or {}), "base_version_id": str(now.id)}
    await session.flush()
    return {"taken": len(chosen), "left": 0 if leave else len(open_) - len(chosen), "revision": copy.version}
