"""One to four next steps, worked out by rules from the person's own rows. No model is asked and nobody is rated."""

import uuid
from dataclasses import asdict, dataclass
from datetime import UTC, datetime, timedelta
from typing import Any

from sqlalchemy import func, or_, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from vitrin_api.models import (
    CoverLetter,
    Export,
    ImportTask,
    JobSnapshot,
    Milestone,
    PutAwayStep,
    Resume,
    Sending,
    ShareComment,
    ShareLink,
    Tailoring,
)
from vitrin_api.services import base

MOST = 4
SOON = timedelta(days=2)


@dataclass
class Step:
    """``kind`` chooses the words; the rest is the evidence they are filled with."""

    kind: str
    ref: str
    resume_id: str | None = None
    title: str = ""
    count: int = 0
    date: str | None = None

    @property
    def key(self) -> str:
        return f"{self.kind}:{self.ref}"


async def _found(session: AsyncSession, owner_id: str, resume_id: uuid.UUID | None) -> list[Step]:
    now = datetime.now(UTC)
    steps: list[Step] = []

    def about(column: Any) -> Any:
        return column == resume_id if resume_id else column.is_not(None)

    comments = await session.execute(
        select(ShareComment.resume_id, Resume.title, func.count(), func.max(ShareComment.created_at))
        .join(Resume, Resume.id == ShareComment.resume_id)
        .where(ShareComment.owner_id == owner_id, ShareComment.status == "open", about(ShareComment.resume_id))
        .where(Resume.deleted_at.is_(None))
        .group_by(ShareComment.resume_id, Resume.title)
        .order_by(func.max(ShareComment.created_at).desc())
        .limit(2)
    )
    for id_, title, count, last in comments:
        steps.append(Step("comments", f"{id_}:{last:%Y%m%d%H%M%S}", str(id_), title, count, last.isoformat()))

    links = await session.scalars(
        select(ShareLink)
        .where(ShareLink.owner_id == owner_id, ShareLink.revoked_at.is_(None), about(ShareLink.resume_id))
        .where(ShareLink.expires_at > now, ShareLink.expires_at < now + SOON, ShareLink.view_count > 0)
        # a link made for one day was meant to end soon
        .where(ShareLink.expires_at - ShareLink.created_at > SOON)
        .order_by(ShareLink.expires_at)
        .limit(1)
    )
    for link in links:
        resume = await session.get(Resume, link.resume_id)
        title = resume.title if resume else ""
        steps.append(
            Step("link_ends", str(link.id), str(link.resume_id), title, link.view_count, link.expires_at.isoformat())
        )

    copies = await session.scalars(
        select(Resume)
        .where(Resume.owner_id == owner_id, Resume.kind == "variant", Resume.deleted_at.is_(None), about(Resume.id))
        .where(Resume.parent_id.in_(select(Resume.id).where(Resume.deleted_at.is_(None))))
        .order_by(Resume.updated_at.desc())
        .limit(5)
    )
    for copy in copies:
        found = await base.compare(session, owner_id, copy.id)
        if offers := found["offers"]:
            ref = f"{copy.id}:{found['base']['version_no']}"
            steps.append(Step("base_changed", ref, str(copy.id), copy.title, len(offers), None))
            break

    if resume_id is None:
        imports = await session.scalars(
            select(ImportTask)
            .where(ImportTask.owner_id == owner_id, ImportTask.status == "ready")
            .order_by(ImportTask.created_at.desc())
            .limit(1)
        )
        for task in imports:
            count = int((task.extraction or {}).get("facts") or 0) if isinstance(task.extraction, dict) else 0
            steps.append(Step("import_ready", str(task.id), None, "", count, task.created_at.isoformat()))
        done = await session.scalars(
            select(Milestone)
            .where(Milestone.owner_id == owner_id, Milestone.settled.is_(False))
            .order_by(Milestone.finished_at.desc())
            .limit(1)
        )
        steps.extend(
            Step("milestone", str(row.id), None, "", len(row.skill_ids), row.finished_at.isoformat()) for row in done
        )

    # a copy was made for a job and never left Vitrin, nor has a letter
    unused = await session.execute(
        select(Tailoring.variant_id, Tailoring.created_at, JobSnapshot.title, Resume.title)
        .join(Resume, Resume.id == Tailoring.variant_id)
        .join(JobSnapshot, JobSnapshot.id == Tailoring.job_snapshot_id)
        .where(Tailoring.owner_id == owner_id, Resume.deleted_at.is_(None), about(Tailoring.variant_id))
        .where(Tailoring.created_at > now - timedelta(days=30))
        .where(
            ~select(Export.id).where(Export.resume_id == Tailoring.variant_id).exists(),
            ~select(ShareLink.id).where(ShareLink.resume_id == Tailoring.variant_id).exists(),
            ~select(Sending.id).where(Sending.resume_id == Tailoring.variant_id).exists(),
            ~select(CoverLetter.id)
            .where(or_(CoverLetter.resume_id == Tailoring.variant_id, CoverLetter.tailoring_id == Tailoring.id))
            .exists(),
        )
        .order_by(Tailoring.created_at.desc())
        .limit(1)
    )
    for id_, made, job, title in unused:
        steps.append(Step("not_sent", str(id_), str(id_), job or title, 0, made.isoformat()))
    return steps


async def next_steps(session: AsyncSession, owner_id: str, resume_id: uuid.UUID | None = None) -> list[dict[str, Any]]:
    gone = set(await session.scalars(select(PutAwayStep.key).where(PutAwayStep.owner_id == owner_id)))
    steps = [step for step in await _found(session, owner_id, resume_id) if step.key not in gone]
    return [{"key": step.key, **asdict(step)} for step in steps]


async def put_away(session: AsyncSession, owner_id: str, key: str) -> None:
    await session.execute(
        insert(PutAwayStep).values(id=uuid.uuid4(), owner_id=owner_id, key=key).on_conflict_do_nothing()
    )
