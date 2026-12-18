"""Comments on a shared résumé, line by line. A proposal changes nothing until the person accepts it."""

import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

from py_common.errors import NotFoundException, ValidationException, problem
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from vitrin_api.models import ShareComment, ShareLink
from vitrin_api.services.contact_service import spend
from vitrin_api.services.resume_service import ResumeService

A_DAY, AT_ALL = 30, 200


def lines(content: dict[str, Any], language: str) -> list[dict[str, str]]:
    """The texts a reader can point at, each with its place as a JSON Pointer."""
    found: list[dict[str, str]] = []

    def add(value: Any, path: str) -> None:
        if isinstance(value, dict):
            key = language if value.get(language) else "en" if value.get("en") else "fa"
            value, path = value.get(key), f"{path}/{key}"
        if isinstance(value, str) and value.strip():
            found.append({"path": path, "text": value})

    basics = content.get("basics") or {}
    for name in ("headline", "summary"):
        add(basics.get(name), f"/basics/{name}")
    for section in ("experience", "projects", "volunteering"):
        for i, item in enumerate(content.get(section) or []):
            if not isinstance(item, dict):
                continue
            add(item.get("description"), f"/{section}/{i}/description")
            for j, point in enumerate(item.get("highlights") or []):
                place = f"/{section}/{i}/highlights/{j}"
                if isinstance(point, dict):
                    add(point.get("text"), f"{place}/text")
                else:
                    add(point, place)
    return found


def view(comment: ShareComment) -> dict[str, Any]:
    return {
        "id": str(comment.id),
        "link_id": str(comment.link_id),
        "resume_id": str(comment.resume_id),
        "path": comment.path,
        "quote": comment.quote,
        "author": comment.author,
        "text": comment.text,
        "proposal": comment.proposal,
        "status": comment.status,
        "created_at": comment.created_at.isoformat(),
    }


async def leave(
    session: AsyncSession,
    link: ShareLink,
    shown: dict[str, Any],
    *,
    language: str,
    author: str,
    text: str,
    path: str | None,
    proposal: str | None,
    challenge: str,
    nonce: int,
) -> ShareComment:
    if not link.allow_comments:
        raise problem(403, "comments-not-allowed", "The owner did not ask for comments")
    quote = None
    if path is not None:
        quote = next((line["text"] for line in lines(shown, language) if line["path"] == path), None)
        if quote is None:
            raise ValidationException("The résumé has no such line")
    elif proposal:
        raise ValidationException("A proposal needs the line it is for")
    await spend(session, challenge, nonce, str(link.id))
    mine = select(func.count()).select_from(ShareComment).where(ShareComment.link_id == link.id)
    today = ShareComment.created_at > datetime.now(UTC) - timedelta(days=1)
    if (await session.scalar(mine.where(today)) or 0) >= A_DAY or (await session.scalar(mine) or 0) >= AT_ALL:
        raise problem(429, "too-many-comments", "This link has received too many comments")
    comment = ShareComment(
        id=uuid.uuid4(),
        owner_id=link.owner_id,
        link_id=link.id,
        resume_id=link.resume_id,
        path=path,
        quote=quote,
        author=author,
        text=text,
        proposal=proposal,
        status="open",
    )
    session.add(comment)
    await session.flush()
    return comment


async def own(session: AsyncSession, owner_id: str, comment_id: uuid.UUID) -> ShareComment:
    comment = await session.scalar(
        select(ShareComment)
        .where(ShareComment.id == comment_id, ShareComment.owner_id == owner_id)
        .with_for_update()
    )
    if comment is None:
        raise NotFoundException("Comment", str(comment_id))
    return comment


async def accept(
    session: AsyncSession, owner_id: str, comment_id: uuid.UUID, *, created_by: str = "user"
) -> ShareComment:
    """Puts the proposal in, only while the line still says what the reader saw."""
    comment = await own(session, owner_id, comment_id)
    if comment.status != "open" or not comment.proposal or not comment.path:
        raise problem(409, "nothing-to-accept", "This comment proposes no change that is still open")
    service = ResumeService(session)
    resume = await service.get_resume(owner_id, comment.resume_id, lock=True)
    _, version = await service.current(owner_id, resume.id)
    now = [*lines(version.content, "fa"), *lines(version.content, "en")]
    if {"path": comment.path, "text": comment.quote} not in now:
        raise problem(409, "line-changed", "The line has changed since this comment was written")
    step = {"op": "replace", "path": comment.path, "value": comment.proposal}
    await service.patch_resume(owner_id, resume.id, resume.version, [step], created_by)
    comment.status = "accepted"
    return comment
