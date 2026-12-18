"""Tailored résumés per month: the plan's limit from Core, the count from Vitrin's own rows."""

import uuid
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any

import structlog
from py_common.errors import problem
from sqlalchemy import func, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from vitrin_api import open_work
from vitrin_api.core_auth import Principal
from vitrin_api.core_client import CoreError, get_core_client
from vitrin_api.db import database
from vitrin_api.models import Tailoring

log = structlog.get_logger()

FREE_TAILORINGS = 5  # the default plan in deploy/resana/product.yaml
UNIT = "tailorings_per_month"


@dataclass(frozen=True, slots=True)
class Plan:
    plan: str
    limit: int | None  # None: no limit
    org_id: str | None = None  # the workspace that pays, when there is one


FREE = Plan("vitrin-free", FREE_TAILORINGS)


async def plan_for(principal: Principal) -> Plan:
    """A workspace's plan counts only for its members, which Core confirms; everyone has the free plan."""
    if not principal.org_id:
        return FREE
    core = get_core_client()
    try:
        person = await core.user(principal.sub)
        if principal.org_id not in {org["id"] for org in person.get("orgs", [])}:
            return FREE
        entitlement = await core.entitlements(principal.org_id)
    except CoreError as exc:
        # nothing is given away while Core cannot answer
        log.info("free_plan_used", reason=exc.code or exc.status)
        return FREE
    limits = entitlement.get("limits") or {}
    if entitlement.get("status") not in ("active", "trialing", "trial") or UNIT not in limits:
        return FREE
    return Plan(str(entitlement.get("plan_id") or entitlement.get("plan") or ""), limits[UNIT], principal.org_id)


async def used(session: AsyncSession, owner_id: str, plan: Plan) -> int:
    month = datetime.now(UTC).replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    mine = Tailoring.org_id == plan.org_id if plan.org_id else Tailoring.owner_id == owner_id
    count = await session.scalar(select(func.count()).select_from(Tailoring).where(mine, Tailoring.created_at >= month))
    return count or 0


async def check(session: AsyncSession, owner_id: str, plan: Plan, *, lock: bool = False) -> None:
    """With ``lock`` the count cannot change until this transaction ends, so two requests cannot share the last one."""
    if lock:
        await session.execute(
            text("SELECT pg_advisory_xact_lock(hashtextextended(:key, 0))"),
            {"key": f"tailoring:{plan.org_id or owner_id}"},
        )
    if plan.limit is not None and await used(session, owner_id, plan) >= plan.limit:
        raise problem(403, "quota-exceeded", f"All {plan.limit} tailored résumés of this month are used", limit=plan.limit)


async def report(plan: Plan, tailoring_id: uuid.UUID) -> None:
    """Core's meter for the workspace. Vitrin's own count decides, and a report Core could not take is sent later."""
    if plan.org_id is None:
        return
    usage: dict[str, Any] = {
        "org_id": plan.org_id, "unit": UNIT, "quantity": 1, "key": f"vitrin-tailoring-{tailoring_id}",
    }
    try:
        await get_core_client().report_usage(**usage)
    except CoreError as exc:
        await open_work.keep(database().session_factory, open_work.USAGE, usage["key"], usage, exc)
