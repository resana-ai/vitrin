"""What Vitrin shows from other Resana products: openings from Jaryan and finished steps from Masir."""

import contextlib
import uuid
from datetime import UTC, datetime
from typing import Annotated, Any

import anyio
from fastapi import APIRouter, Depends, Request, status
from py_common.errors import APIException, NotFoundException, problem
from sqlalchemy import select
from vitrin_api.core_auth import Principal, require_person
from vitrin_api.db import Session
from vitrin_api.models import Fact, Milestone
from vitrin_api.paging import Window, listed_page
from vitrin_api.services import partners

router = APIRouter(prefix="/v1", tags=["Other products"])

Reader = Annotated[Principal, Depends(require_person("vitrin.resumes:read", human_only=True))]
Facts = Annotated[Principal, Depends(require_person("vitrin.facts:read", human_only=True))]
Writer = Annotated[Principal, Depends(require_person("vitrin.facts:write", human_only=True))]


@router.get("/partners")
async def list_partners(who: Reader) -> dict[str, dict[str, Any]]:
    """The products that are connected here, with the address of their pages."""
    return await partners.pages()


@router.get("/jobs/{job_id}")
async def get_job(job_id: str, who: Reader) -> dict[str, Any]:
    """An opening in Jaryan, to check before a résumé is compared with it."""
    return await partners.job(job_id)


async def _own(session: Session, owner_id: str, id_: uuid.UUID) -> Milestone:
    row = await session.scalar(
        select(Milestone)
        .where(Milestone.id == id_, Milestone.owner_id == owner_id)
        .with_for_update()
    )
    if row is None:
        raise NotFoundException("Milestone", str(id_))
    return row


async def _names(rows: list[Milestone]) -> list[list[dict[str, str]] | None]:
    """``None`` when Masir does not answer: the names are missing then, not the skills. Each skill is asked once."""
    found: dict[str, dict[str, str]] = {}
    slots = anyio.Semaphore(8)

    async def ask(id_: str) -> None:
        async with slots:
            with contextlib.suppress(APIException):
                found[id_] = await partners.skill(id_)

    async with anyio.create_task_group() as tasks:
        for id_ in {i for row in rows for i in row.skill_ids[:20]}:
            tasks.start_soon(ask, id_)
    return [
        [found[i] for i in row.skill_ids[:20]]
        if all(i in found for i in row.skill_ids[:20])
        else None
        for row in rows
    ]


@router.get("/milestones")
async def list_milestones(request: Request, who: Facts, session: Session) -> list[dict[str, Any]]:
    """Finished steps of the person's plan in Masir that they have not decided about."""
    rows = list(
        await session.scalars(
            await listed_page(
                request,
                session,
                select(Milestone)
                .where(Milestone.owner_id == who.sub, Milestone.settled.is_(False))
                .order_by(Milestone.finished_at.desc(), Milestone.id),
                Window(10, 0),
            )
        )
    )
    await session.commit()  # no connection waits on the other product
    return [
        {
            "id": str(row.id),
            "roadmap_id": str(row.roadmap_id),
            "milestone_id": str(row.milestone_id),
            "finished_at": row.finished_at.isoformat(),
            "skills": names,
        }
        for row, names in zip(rows, await _names(rows), strict=True)
    ]


@router.post("/milestones/{milestone_id}/facts", status_code=status.HTTP_201_CREATED)
async def add_as_facts(milestone_id: uuid.UUID, who: Writer, session: Session) -> dict[str, int]:
    """The person says these are skills of theirs. Those already among the facts are not added twice."""
    row = await _own(session, who.sub, milestone_id)
    await session.commit()  # no connection waits on the other product
    names = (await _names([row]))[0]
    if names is None:
        raise problem(503, "source-unavailable", "The other product does not answer right now")
    row = await _own(session, who.sub, milestone_id)
    known = {
        str(name).casefold()
        for payload in await session.scalars(
            select(Fact.payload).where(Fact.owner_id == who.sub, Fact.type == "skill")
        )
        for name in (
            payload["name"].values()
            if isinstance(payload.get("name"), dict)
            else [payload.get("name")]
        )
    }
    fresh = [name for name in names if not known & {name["fa"].casefold(), name["en"].casefold()}]
    for name in fresh:
        session.add(
            Fact(
                id=uuid.uuid4(),
                owner_id=who.sub,
                type="skill",
                payload={"name": name},
                provenance="user_answer",
                evidence_ref=f"masir:milestone:{row.milestone_id}",
                status="confirmed",
                confirmed_at=datetime.now(UTC),
            )
        )
    row.settled = True
    return {"added": len(fresh)}


@router.delete("/milestones/{milestone_id}", status_code=status.HTTP_204_NO_CONTENT)
async def put_away(milestone_id: uuid.UUID, who: Writer, session: Session) -> None:
    (await _own(session, who.sub, milestone_id)).settled = True
