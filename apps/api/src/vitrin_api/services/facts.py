"""The person's facts. Only confirmed ones ever ground generated text."""

import uuid
from typing import Any, Literal, get_args

from py_common.errors import NotFoundException, ValidationException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from vitrin_ai.fact_lock.validator import FactLockValidator
from vitrin_ai.llm import FactLockFailed
from vitrin_ai.pipeline.tailor import text_of
from vitrin_api.models import Fact, Suggestion

FactType = Literal["employment", "education", "project", "skill", "metric", "certificate", "language", "award"]
FACT_TYPES = get_args(FactType)
MAX_GROUNDS = 500  # the newest
_LABELS = ("name", "title", "value", "text", "company", "institution", "degree")


def check_payload(payload: dict[str, Any]) -> dict[str, Any]:
    if len(payload) > 30 or len(text_of(payload)) > 10_000:
        raise ValidationException("The fact is too large")
    if not any(text_of(payload.get(key)).strip() for key in _LABELS):
        raise ValidationException("A fact needs a name, a title or a value")
    return payload


def grounding(fact: Fact) -> dict[str, Any]:
    """A fact as the AI pipelines read it."""
    label = next((text for key in _LABELS if (text := text_of(fact.payload.get(key)).strip())), "")
    return {"id": str(fact.id), "type": fact.type, "value": label, "context": text_of(fact.payload)}


async def confirmed(session: AsyncSession, owner_id: str) -> list[dict[str, Any]]:
    rows = await session.scalars(
        select(Fact)
        .where(Fact.owner_id == owner_id, Fact.status == "confirmed")
        .order_by(Fact.created_at.desc())
        .limit(MAX_GROUNDS)
    )
    return [grounding(fact) for fact in reversed(rows.all())]


async def get_fact(session: AsyncSession, owner_id: str, fact_id: uuid.UUID) -> Fact:
    fact = await session.scalar(
        select(Fact).where(Fact.id == fact_id, Fact.owner_id == owner_id).with_for_update()
    )
    if fact is None:
        raise NotFoundException("Fact", str(fact_id))
    return fact


async def evidence(
    session: AsyncSession, owner_id: str, refs: set[str]
) -> dict[str, dict[str, Any]]:
    """The owner's confirmed records, with positions in the full, paginated facts view."""
    if not refs:
        return {}
    ordered = (
        select(Fact.id, (func.row_number().over(order_by=(Fact.created_at, Fact.id)) - 1).label("position"))
        .where(Fact.owner_id == owner_id, Fact.status == "confirmed")
        .subquery()
    )
    rows = await session.execute(
        select(Fact, ordered.c.position)
        .join(ordered, ordered.c.id == Fact.id)
        .where(Fact.id.in_([uuid.UUID(ref) for ref in refs]))
    )
    return {
        str(f.id): {"id": str(f.id), "label": grounding(f)["value"][:160], "position": pos}
        for f, pos in rows
    }


async def _matched(
    session: AsyncSession,
    owner_id: str,
    resume_id: uuid.UUID,
    content: dict[str, Any],
) -> list[Suggestion]:
    proposed = await session.scalars(
        select(Suggestion).where(
            Suggestion.owner_id == owner_id,
            Suggestion.resume_id == resume_id,
            Suggestion.after != "",
            func.strpos(text_of(content), Suggestion.after) > 0,
        )
    )
    return list(proposed)


async def carry_claims(
    session: AsyncSession,
    owner_id: str,
    source_id: uuid.UUID,
    destination_id: uuid.UUID,
    content: dict[str, Any],
) -> None:
    """Keep the evidence for unchanged wording in a copy without offering the same edit twice."""
    for original in await _matched(session, owner_id, source_id, content):
        session.add(Suggestion(
            id=uuid.uuid4(), owner_id=owner_id, resume_id=destination_id, path=original.path,
            before=original.before, after=original.after, fact_refs=list(original.fact_refs),
            status="inherited",
        ))


async def check_claims(
    session: AsyncSession,
    owner_id: str,
    resume_id: uuid.UUID,
    content: dict[str, Any],
) -> None:
    """Recheck unchanged suggestions before release, even if saved before their evidence changed."""
    await check_suggestions(session, owner_id, await _matched(session, owner_id, resume_id, content))


async def check_suggestions(session: AsyncSession, owner_id: str, suggestions: list[Suggestion]) -> None:
    """An old decision cannot substitute for a current, owner-confirmed source."""
    refs = {uuid.UUID(ref) for suggestion in suggestions for ref in suggestion.fact_refs}
    available: dict[str, dict[str, Any]] = {}
    if refs:
        confirmed_rows = await session.scalars(
            select(Fact)
            .where(Fact.owner_id == owner_id, Fact.status == "confirmed", Fact.id.in_(refs))
            .with_for_update(read=True)
        )
        available = {str(f.id): grounding(f) for f in confirmed_rows}
    for suggestion in suggestions:
        known = [available[ref] for ref in suggestion.fact_refs if ref in available]
        check = FactLockValidator().validate(suggestion.after, known, [suggestion.before])
        if not check.is_valid:
            raise FactLockFailed(check.unsupported_entities)
