"""/v1/facts and /v1/glossary. A fact becomes confirmed only by the person's own hand."""

import json
import uuid
from datetime import UTC, datetime
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, Query, Request, status
from py_common.errors import NotFoundException, problem
from pydantic import BaseModel, Field
from sqlalchemy import delete, or_, select
from vitrin_api.core_auth import TOOL, Principal, require_person
from vitrin_api.db import Session
from vitrin_api.services.history import HistoryQuery, HistoryResult, find_history
from vitrin_api.models import Fact, GlossaryTerm
from vitrin_api.paging import Paging, listed_page
from vitrin_api.services.facts import FactType, check_payload, get_fact

router = APIRouter(prefix="/v1", tags=["Facts"])

Reader = Annotated[Principal, Depends(require_person("vitrin.facts:read", human_only=True))]
Writer = Annotated[Principal, Depends(require_person("vitrin.facts:write", human_only=True))]


class CreateFactBody(BaseModel):
    type: FactType
    payload: dict[str, Any]
    provenance: Literal["manual", "user_answer"] = "manual"
    evidence_ref: str | None = Field(default=None, max_length=2000)


class PatchFactBody(BaseModel):
    payload: dict[str, Any] | None = None
    evidence_ref: str | None = Field(default=None, max_length=2000)


class BulkConfirmBody(BaseModel):
    fact_ids: list[uuid.UUID] = Field(min_length=1, max_length=500)


class GlossaryBody(BaseModel):
    kind: Literal["company", "university", "title", "name", "term"] = "term"
    fa: str = Field(min_length=1, max_length=255)
    en: str = Field(min_length=1, max_length=255)


def view(fact: Fact) -> dict[str, Any]:
    return {
        "id": str(fact.id),
        "type": fact.type,
        "payload": fact.payload,
        "provenance": fact.provenance,
        "status": fact.status,
        "confidence": fact.confidence,
        "import_id": str(fact.import_id) if fact.import_id else None,
        "evidence_ref": fact.evidence_ref,
        "confirmed_at": fact.confirmed_at.isoformat() if fact.confirmed_at else None,
        "created_at": fact.created_at.isoformat(),
    }


# A private ASGI value installed by the in-process MCP bridge, never a request header.
FACT_REVIEW = "vitrin.fact_review"


def reviewed(fact: Fact) -> dict[str, str]:
    """Return the exact old text and timestamp that a single-fact decision has to match."""
    return {
        "fact_id": str(fact.id),
        "expected_text": json.dumps(
            fact.payload, ensure_ascii=False, sort_keys=True, separators=(",", ":")
        ),
        "version": fact.updated_at.astimezone(UTC).isoformat(),
    }


def require_current(request: Request, fact: Fact) -> None:
    """Called with the owner's row locked, even after Core has accepted a previous review."""
    if TOOL not in request.scope:
        return
    if (
        request.scope.get(FACT_REVIEW) != reviewed(fact)
        or fact.status == "rejected"
        or (request.scope[TOOL] == "confirm_career_fact" and fact.status != "pending")
    ):
        raise problem(409, "stale-fact", "This fact changed. Read it and ask for a new decision.")


@router.get("/facts")
async def list_facts(
    request: Request,
    who: Reader,
    session: Session,
    page: Paging,
    status_filter: Annotated[Literal["confirmed", "pending", "rejected"] | None, Query()] = None,
    type_filter: Annotated[FactType | None, Query()] = None,
) -> list[dict[str, Any]]:
    stmt = select(Fact).where(Fact.owner_id == who.sub)
    if expected := request.scope.get(FACT_REVIEW):
        stmt = stmt.where(Fact.id == uuid.UUID(expected["fact_id"]))
    if status_filter:
        stmt = stmt.where(Fact.status == status_filter)
    if type_filter:
        stmt = stmt.where(Fact.type == type_filter)
    rows = await session.scalars(
        await listed_page(request, session, stmt.order_by(Fact.created_at, Fact.id), page)
    )
    if TOOL in request.scope:
        return [reviewed(f) | {"type": f.type, "status": f.status} for f in rows]
    return [view(f) for f in rows]


@router.post("/facts/search")
async def find_facts(
    who: Annotated[Principal, Depends(require_person("vitrin.facts:read", human_only=True))],
    session: Session,
    body: HistoryQuery,
) -> HistoryResult:
    """Search the signed-in person's facts and return positions in their ordered list."""
    return await find_history(session, who.sub, body, "facts")


@router.post("/facts", status_code=status.HTTP_201_CREATED)
async def create_fact(body: CreateFactBody, who: Writer, session: Session) -> dict[str, Any]:
    fact = Fact(
        id=uuid.uuid4(),
        owner_id=who.sub,
        type=body.type,
        payload=check_payload(body.payload),
        provenance=body.provenance,
        evidence_ref=body.evidence_ref,
        status="confirmed",
        confirmed_at=datetime.now(UTC),
    )
    session.add(fact)
    await session.flush()
    return view(fact)


@router.patch("/facts/{fact_id}")
async def change_fact(
    request: Request, fact_id: uuid.UUID, body: PatchFactBody, who: Writer, session: Session
) -> dict[str, Any]:
    fact = await get_fact(session, who.sub, fact_id)
    require_current(request, fact)
    if body.payload is not None:
        fact.payload = check_payload(body.payload)
    if "evidence_ref" in body.model_fields_set:
        fact.evidence_ref = body.evidence_ref
    return view(fact)


async def _confirm(session: Session, owner_id: str, ids: list[uuid.UUID]) -> list[Fact]:
    facts = list(
        await session.scalars(
            select(Fact)
            .where(Fact.id.in_(ids), Fact.owner_id == owner_id)
            .order_by(Fact.id)
            .with_for_update()
        )
    )
    if missing := set(ids) - {f.id for f in facts}:
        raise NotFoundException("Fact", str(sorted(missing)[0]))
    for fact in facts:
        fact.status, fact.confirmed_at = "confirmed", fact.confirmed_at or datetime.now(UTC)
    return facts


@router.post("/facts/bulk-confirm")
async def bulk_confirm(body: BulkConfirmBody, who: Writer, session: Session) -> dict[str, Any]:
    return {"confirmed": len(await _confirm(session, who.sub, body.fact_ids))}


@router.post("/facts/{fact_id}/confirm")
async def confirm_fact(
    request: Request, fact_id: uuid.UUID, who: Writer, session: Session
) -> dict[str, Any]:
    if TOOL in request.scope:
        require_current(request, await get_fact(session, who.sub, fact_id))
    return view((await _confirm(session, who.sub, [fact_id]))[0])


@router.post("/facts/{fact_id}/reject")
async def reject_fact(fact_id: uuid.UUID, who: Writer, session: Session) -> dict[str, Any]:
    fact = await get_fact(session, who.sub, fact_id)
    fact.status, fact.confirmed_at = "rejected", None
    return view(fact)


@router.delete("/facts/{fact_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_fact(fact_id: uuid.UUID, who: Writer, session: Session) -> None:
    await session.delete(await get_fact(session, who.sub, fact_id))


@router.get("/glossary")
async def list_terms(
    request: Request, who: Reader, session: Session, page: Paging
) -> list[dict[str, Any]]:
    rows = await session.scalars(
        await listed_page(
            request,
            session,
            select(GlossaryTerm)
            .where(or_(GlossaryTerm.owner_id == who.sub, GlossaryTerm.is_system))
            .order_by(GlossaryTerm.is_system, GlossaryTerm.en, GlossaryTerm.id),
            page,
        )
    )
    return [
        {"id": str(t.id), "kind": t.kind, "fa": t.fa, "en": t.en, "is_system": t.is_system}
        for t in rows
    ]


@router.post("/glossary", status_code=status.HTTP_201_CREATED)
async def add_term(body: GlossaryBody, who: Writer, session: Session) -> dict[str, Any]:
    term = GlossaryTerm(
        id=uuid.uuid4(), owner_id=who.sub, kind=body.kind, fa=body.fa, en=body.en, is_system=False
    )
    session.add(term)
    await session.flush()
    return {"id": str(term.id), "kind": term.kind, "fa": term.fa, "en": term.en, "is_system": False}


@router.delete("/glossary/{term_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_term(term_id: uuid.UUID, who: Writer, session: Session) -> None:
    gone = await session.execute(
        delete(GlossaryTerm)
        .where(
            GlossaryTerm.id == term_id,
            GlossaryTerm.owner_id == who.sub,
            GlossaryTerm.is_system.is_(False),
        )
        .returning(GlossaryTerm.id)
    )
    if gone.scalar_one_or_none() is None:
        raise NotFoundException("Term", str(term_id))
