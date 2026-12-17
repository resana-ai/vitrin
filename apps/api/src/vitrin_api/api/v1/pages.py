"""/v1/pages and /v1/share-links for their owner, and what the public sees of them under /v1/public."""

import uuid
from collections.abc import Iterable
from typing import Annotated, Any, Literal
from urllib.parse import quote

import structlog
from fastapi import APIRouter, BackgroundTasks, Depends, Header, Path, Response, status
from py_common.errors import APIException, NotFoundException, problem
from pydantic import BaseModel, Field, field_validator, model_validator
from sqlalchemy import func, select
from vitrin_api import limits, open_work, urls
from vitrin_api.core_auth import Principal, require_person
from vitrin_api.db import Session, database
from vitrin_api.services.history import HistoryQuery, HistoryResult, find_history
from vitrin_api.models import Badge, Page, PageMessage, PageReport, ShareComment, ShareLink
from vitrin_api.paging import LongPaging, Paging
from vitrin_api.render.document import qr_image
from vitrin_api.services import comments, exports, pages, preview, shares
from vitrin_api.services.contact_service import challenges, leave_message
from vitrin_api.text import localized

router = APIRouter(prefix="/v1", tags=["Pages & Share Links"])
log = structlog.get_logger()
PDF = "application/pdf"

Reader = Annotated[Principal, Depends(require_person("vitrin.pages:read", human_only=True))]
# agents publish through MCP, where a person approves it first
Writer = Annotated[Principal, Depends(require_person("vitrin.pages:write", human_only=True))]
Sharer = Annotated[Principal, Depends(require_person("vitrin.shares:write", human_only=True))]
Editor = Annotated[Principal, Depends(require_person("vitrin.resumes:write", human_only=True))]
Username = Annotated[str, Path(max_length=50)]
Token = Annotated[str, Path(max_length=100)]


class UpsertPageRequest(BaseModel):
    username: str = Field(min_length=3, max_length=30)
    theme: Literal["day", "night", "dark-blue"] = "day"
    contact_enabled: bool = True
    config: dict[str, Any] = Field(default_factory=dict, max_length=50)
    resume_id: uuid.UUID | None = None


class PublishPageRequest(BaseModel):
    publish: bool = True
    visibility: pages.Visibility = "unlisted"
    indexable: bool = False
    resume_id: uuid.UUID | None = None


class MessageStatus(BaseModel):
    status: Literal["new", "read", "archived", "spam"]


class BadgeChoice(BaseModel):
    shown: list[uuid.UUID] = Field(max_length=100)


class BadgePageChoice(BadgeChoice):
    """A single reviewed page. Decisions on all other pages stay untouched."""

    visible: list[uuid.UUID] = Field(min_length=1, max_length=100)
    previously_shown: list[uuid.UUID] = Field(max_length=100)

    @model_validator(mode="after")
    def valid_selection(self) -> "BadgePageChoice":
        for ids in (self.visible, self.previously_shown, self.shown):
            if len(set(ids)) != len(ids):
                raise ValueError("A badge should appear only once in each list")
        if (set(self.shown) | set(self.previously_shown)) - set(self.visible):
            raise ValueError("Review each badge on the page before changing it")
        return self


class ContactMessageRequest(BaseModel):
    sender_name: str = Field(min_length=2, max_length=100)
    sender_contact: str = Field(min_length=5, max_length=100)
    message: str = Field(min_length=5, max_length=2000)
    challenge_token: str = Field(max_length=200)
    nonce: int = Field(ge=0)


class ReportRequest(BaseModel):
    reason: Literal["impersonation", "false_information", "abuse", "privacy", "other"]
    details: str = Field(default="", max_length=2000)


class CreateShareLinkRequest(BaseModel):
    resume_id: uuid.UUID | None = None
    version_id: uuid.UUID | None = None
    mode: Literal["latest", "fixed_version"] = "latest"
    expires_in_days: Literal[1, 7, 30] = 7
    allow_download: bool = False
    purpose: str | None = Field(default=None, max_length=100)
    slug: str | None = Field(default=None, max_length=40)
    password: str | None = Field(default=None, min_length=6, max_length=100)
    show_contacts: bool | None = Field(default=None, description="Only true publishes contacts, even when downloading is allowed.")
    allow_comments: bool = False
    card: bool = False

    @field_validator("purpose", "slug")
    @classmethod
    def _blank_is_none(cls, value: str | None) -> str | None:
        return (value or "").strip() or None


class PatchShareLinkRequest(BaseModel):
    allow_download: bool | None = None
    show_contacts: bool | None = None
    allow_comments: bool | None = None
    card: bool | None = None
    purpose: str | None = Field(default=None, max_length=100)
    password: str | None = Field(default=None, min_length=6, max_length=100)  # null takes it away


class Unlock(BaseModel):
    password: str = Field(max_length=100)


class CommentRequest(BaseModel):
    author: str = Field(min_length=2, max_length=60)
    text: str = Field(default="", max_length=1000)
    path: str | None = Field(default=None, max_length=200)
    proposal: str | None = Field(default=None, max_length=1000)
    language: Literal["fa", "en"] = "fa"
    challenge_token: str = Field(max_length=200)
    nonce: int = Field(ge=0)

    @model_validator(mode="after")
    def _says_something(self) -> "CommentRequest":
        self.proposal = (self.proposal or "").strip() or None
        if not self.text.strip() and not self.proposal:
            raise ValueError("write a comment or a proposal")
        return self


def page_view(page: Page) -> dict[str, Any]:
    return {
        "configured": True,
        "id": str(page.id),
        "username": page.username,
        "url": urls.page(page.username),
        "theme": page.theme,
        "status": page.status,
        "indexable": page.indexable,
        "resume_id": str(page.resume_id) if page.resume_id else None,
        "published_version_id": str(page.published_version_id) if page.published_version_id else None,
        "published_at": page.published_at.isoformat() if page.published_at else None,
        "suspended_reason": page.suspended_reason if page.status == "suspended" else None,
        "contact_enabled": page.contact_enabled,
        "config": page.config,
    }


# ---- the owner's page -------------------------------------------------------------------------


@router.get("/pages")
async def get_page(who: Reader, session: Session) -> dict[str, Any]:
    page = await pages.own_page(session, who.sub)
    if page is None:
        return {"configured": False, "username": "", "theme": "dark-blue", "contact_enabled": True, "status": "draft"}
    return page_view(page)


@router.put("/pages")
async def upsert_page(body: UpsertPageRequest, who: Writer, session: Session) -> dict[str, Any]:
    return page_view(await pages.save_page(session, who.sub, **body.model_dump()))


@router.post("/pages/publish")
async def toggle_publish(body: PublishPageRequest, who: Writer, session: Session) -> dict[str, Any]:
    page = await pages.require_page(session, who.sub)
    if body.publish:
        version = await pages.prepare_publish(session, page, body.resume_id)
        pages.publish(session, page, version, body.visibility, body.indexable)
    elif page.status == "suspended":
        raise problem(403, "page-suspended", "This page is suspended")
    elif page.status in pages.LIVE:
        pages.unpublish(session, page, "owner")
    return page_view(page)


@router.get("/pages/stats")
async def page_stats(who: Reader, session: Session) -> dict[str, Any]:
    """Visits by day for the last 30 days. Only a count is kept, nothing about who came."""
    return await pages.visits(session, who.sub)


@router.get("/pages/messages")
async def list_messages(who: Reader, session: Session, page: Paging) -> list[dict[str, Any]]:
    rows = await session.scalars(
        page.of(
            select(PageMessage)
            .join(Page, Page.id == PageMessage.page_id)
            .where(Page.owner_id == who.sub)
            .order_by(PageMessage.created_at.desc())
        )
    )
    return [
        {
            "id": str(m.id),
            "sender_name": m.sender_name,
            "sender_contact": m.sender_contact,
            "message": m.message,
            "status": m.status,
            "created_at": m.created_at.isoformat(),
        }
        for m in rows
    ]


@router.patch("/pages/messages/{message_id}")
async def mark_message(message_id: uuid.UUID, body: MessageStatus, who: Writer, session: Session) -> dict[str, Any]:
    message = await session.scalar(
        select(PageMessage)
        .join(Page, Page.id == PageMessage.page_id)
        .where(PageMessage.id == message_id, Page.owner_id == who.sub)
        .with_for_update(of=PageMessage)
    )
    if message is None:
        raise NotFoundException("Message", str(message_id))
    message.status = body.status
    return {"id": str(message.id), "status": message.status}


@router.get("/pages/badges")
async def list_badges(
    who: Reader, session: Session, page: LongPaging, badge_id: uuid.UUID | None = None
) -> list[dict[str, Any]]:
    """Badges from Tavan and credentials from Tik. None is on the page until the person puts it there."""
    query = select(Badge).where(Badge.owner_id == who.sub, Badge.revoked.is_(False))
    if badge_id is not None:
        query = query.where(Badge.id == badge_id)
    rows = await session.scalars(page.of(query.order_by(Badge.created_at, Badge.id)))
    return _badges(rows)


def _badges(rows: Iterable[Badge]) -> list[dict[str, Any]]:
    return [
        {
            "id": str(b.id),
            "source": b.source,
            "kind": b.kind,
            "url": b.url,
            "shown": b.shown,
            "date": f"{b.created_at:%Y-%m}",
        }
        for b in rows
    ]


@router.patch("/pages/badges")
async def update_badge_page(
    body: BadgePageChoice, who: Writer, session: Session
) -> list[dict[str, Any]]:
    """Update the reviewed badges only. Reload after a revocation or a conflicting edit."""
    rows = list(
        await session.scalars(
            select(Badge)
            .where(Badge.owner_id == who.sub, Badge.revoked.is_(False), Badge.id.in_(body.visible))
            .order_by(Badge.id)
            .with_for_update()
        )
    )
    if missing := set(body.visible) - {b.id for b in rows}:
        raise NotFoundException("Badge", str(sorted(missing)[0]))
    if {b.id for b in rows if b.shown} != set(body.previously_shown):
        raise problem(
            409,
            "badge-selection-changed",
            "The badges on this page changed. Reload and review them again.",
        )
    selected = set(body.shown)
    for badge in rows:
        badge.shown = badge.id in selected
    await session.flush()
    return _badges(sorted(rows, key=lambda b: (b.created_at, b.id)))


@router.put("/pages/badges")
async def show_badges(body: BadgeChoice, who: Writer, session: Session) -> list[dict[str, Any]]:
    rows = list(
        await session.scalars(
            select(Badge).where(Badge.owner_id == who.sub, Badge.revoked.is_(False)).order_by(Badge.id).with_for_update()
        )
    )
    if missing := set(body.shown) - {b.id for b in rows}:
        raise NotFoundException("Badge", str(sorted(missing)[0]))
    for badge in rows:
        badge.shown = badge.id in body.shown
    await session.flush()
    return _badges(sorted(rows, key=lambda b: (b.created_at, b.id)))


# ---- the public page --------------------------------------------------------------------------


def _uncached(response: Response, *, indexable: bool = False) -> None:
    """An unpublished page or a revoked link must not live on in anyone's cache."""
    response.headers["Cache-Control"] = "no-store"
    if not indexable:
        response.headers["X-Robots-Tag"] = "noindex, nofollow"


@router.get("/public/pages/{username}")
async def get_public_page(
    username: Username, response: Response, session: Session, lang: Literal["fa", "en"] = "fa"
) -> dict[str, Any]:
    page = await pages.live_page(session, username)
    _uncached(response, indexable=page.indexable)
    return await pages.public_view(session, page, lang)


@router.post("/public/pages/{username}/visits", status_code=status.HTTP_204_NO_CONTENT)
async def count_visit(username: Username, session: Session) -> None:
    await pages.count_visit(session, await pages.live_page(session, username))


@router.post("/public/pages/{username}/challenge")
async def get_challenge(username: Username, session: Session) -> dict[str, Any]:
    page = await pages.live_page(session, username)
    return challenges().generate_challenge(audience=page.username)


@router.post("/public/pages/{username}/contact", status_code=status.HTTP_201_CREATED)
async def submit_contact_message(username: Username, body: ContactMessageRequest, session: Session) -> dict[str, Any]:
    page = await pages.live_page(session, username)
    if not page.contact_enabled:
        raise NotFoundException("This page takes no messages")
    row = await leave_message(
        session,
        page,
        name=body.sender_name,
        contact=body.sender_contact,
        message=body.message,
        challenge=body.challenge_token,
        nonce=body.nonce,
    )
    return {"status": "sent", "message_id": str(row.id)}


@router.post("/public/pages/{username}/reports", status_code=status.HTTP_202_ACCEPTED)
async def report_page(username: Username, body: ReportRequest, session: Session) -> dict[str, str]:
    page = await pages.live_page(session, username)
    waiting = await session.scalar(
        select(func.count()).select_from(PageReport).where(PageReport.page_id == page.id, PageReport.status == "open")
    )
    # beyond a hundred open reports one more says nothing new
    if (waiting or 0) < 100:
        session.add(
            PageReport(id=uuid.uuid4(), page_id=page.id, reason=body.reason, details=body.details, status="open")
        )
    return {"status": "received"}


# ---- share links ------------------------------------------------------------------------------


def link_view(link: ShareLink) -> dict[str, Any]:
    return {
        "id": str(link.id),
        "resume_id": str(link.resume_id),
        "mode": link.mode,
        "version_no": link.fixed_version_no,
        "purpose": link.purpose,
        "allow_download": link.allow_download,
        "show_contacts": link.show_contacts,
        "allow_comments": link.allow_comments,
        "card": link.card,
        "locked": link.password_hash is not None,
        "by_mail": link.by_mail,
        "url": shares.share_url(link.slug) if link.slug else None,  # any other address was shown once
        "view_count": link.view_count,
        "download_count": link.download_count,
        "last_viewed_at": link.last_viewed_at.isoformat() if link.last_viewed_at else None,
        "revoked_at": link.revoked_at.isoformat() if link.revoked_at else None,
        "expires_at": link.expires_at.isoformat(),
        "created_at": link.created_at.isoformat(),
    }


@router.post("/share-links", status_code=status.HTTP_201_CREATED)
async def create_share_link(body: CreateShareLinkRequest, who: Sharer, session: Session) -> dict[str, Any]:
    """The token is in this answer and nowhere else afterwards."""
    link, token = await shares.create_link(
        session,
        who.sub,
        resume_id=body.resume_id,
        version_id=body.version_id,
        fixed=body.mode == "fixed_version",
        days=body.expires_in_days,
        allow_download=body.allow_download,
        purpose=body.purpose,
        slug=body.slug,
        password=body.password,
        show_contacts=body.show_contacts,
        allow_comments=body.allow_comments,
        card=body.card,
    )
    url = shares.share_url(token)
    return {**link_view(link), "token": token, "url": url, "share_url": url, "qr": qr_image(url)}


@router.get("/share-links")
async def list_share_links(who: Sharer, session: Session, page: LongPaging) -> list[dict[str, Any]]:
    rows = await session.scalars(
        page.of(select(ShareLink).where(ShareLink.owner_id == who.sub).order_by(ShareLink.created_at.desc(), ShareLink.id))
    )
    return [link_view(link) for link in rows]


@router.post("/share-links/search")
async def find_shares(
    who: Annotated[Principal, Depends(require_person("vitrin.shares:write", human_only=True))],
    session: Session,
    body: HistoryQuery,
) -> HistoryResult:
    """Search the signed-in person's shares and return positions in their ordered list."""
    return await find_history(session, who.sub, body, "shares")


@router.get("/share-links/{link_id}")
async def get_share_link(link_id: uuid.UUID, who: Sharer, session: Session) -> dict[str, Any]:
    return link_view(await shares.own_link(session, who.sub, link_id))


@router.patch("/share-links/{link_id}")
async def change_share_link(
    link_id: uuid.UUID, body: PatchShareLinkRequest, who: Sharer, session: Session
) -> dict[str, Any]:
    link = await shares.own_link(session, who.sub, link_id)
    for name in ("allow_download", "show_contacts", "allow_comments", "card"):
        if (wanted := getattr(body, name)) is not None:
            setattr(link, name, wanted)
    if "password" in body.model_fields_set:
        if body.password is None and link.slug:
            raise problem(422, "password-needed", "An address of your own can be guessed, so it needs a password")
        link.password_hash = await shares.hashed(body.password) if body.password else None
    if "purpose" in body.model_fields_set:
        link.purpose = body.purpose
    return link_view(link)


@router.delete("/share-links/{link_id}", status_code=status.HTTP_204_NO_CONTENT)
async def revoke_share_link(link_id: uuid.UUID, who: Sharer, session: Session) -> None:
    link = await shares.own_link(session, who.sub, link_id)
    link.revoked_at = link.revoked_at or func.now()


Pass = Annotated[str | None, Header(alias="X-Share-Pass", max_length=100)]
Lang = Literal["fa", "en"]


@router.post("/public/share/{token}/unlock")
async def unlock_share_link(token: Token, body: Unlock, response: Response, session: Session) -> dict[str, Any]:
    """The pass that opens a link with a password for an hour. Send it back as ``X-Share-Pass``."""
    _uncached(response)
    return {"pass": await shares.unlock(session, token, body.password), "seconds": shares.OPEN_SECONDS}


@router.get("/public/share/{token}/card")
async def share_card(token: Token, response: Response, session: Session, lang: Lang = "fa") -> dict[str, str]:
    """What a messenger may show of the link: nothing, unless the person allowed the name. Not counted as a view."""
    _uncached(response)
    try:
        link, _, version = await shares.open_link(session, token)
    except APIException:
        return {}
    if not link.card:
        return {}
    basics = version.content.get("basics") or {}
    return {"name": localized(basics.get("full_name"), lang), "headline": localized(basics.get("headline"), lang)}


@router.get("/public/share/{token}")
async def open_share_link(
    token: Token, response: Response, session: Session, later: BackgroundTasks, given: Pass = None, lang: Lang = "fa"
) -> dict[str, Any]:
    _uncached(response)
    link, resume, version = await shares.open_link(session, token, given)
    first = link.view_count == 0  # counting changes the number on this very object
    await shares.count_view(session, link)
    if first:
        later.add_task(_tell, link.owner_id, link.id, "opened")
    content = shares.shown_content(link, version.content)
    return {
        "title": resume.title,
        "languages": resume.languages,
        "content": content,
        "allow_download": link.allow_download,
        "allow_comments": link.allow_comments,
        "lines": comments.lines(content, lang) if link.allow_comments else [],
        "expires_at": link.expires_at.isoformat(),
    }


@router.get("/public/share/{token}/pages")
async def shared_pages(
    token: Token, response: Response, session: Session, given: Pass = None, lang: Lang = "fa"
) -> dict[str, Any]:
    """The same pages the file has. Without the contact details when the person hid them."""
    _uncached(response)
    link, _, version = await shares.open_link(session, token, given)
    await session.commit()
    await limits.take("link", str(link.id))
    shown = await preview.pages(session, link.owner_id, shares.shown_content(link, version.content), lang)
    return {key: shown[key] for key in ("pages", "count", "text")}


@router.get("/public/share/{token}/download", response_class=Response, responses={200: {"content": {PDF: {}}}})
async def download_shared(token: Token, session: Session, given: Pass = None, lang: Lang = "fa") -> Response:
    """The PDF, made for this answer and kept nowhere."""
    link, _, version = await shares.open_link(session, token, given)
    if not link.allow_download:
        raise problem(403, "download-not-allowed", "The owner did not allow downloads")
    await session.commit()
    await limits.take("link", str(link.id))
    content = shares.shown_content(link, version.content)
    data, _ = await preview.look(session, link.owner_id, content, lang)
    await shares.count_download(session, link)
    name = quote(exports.file_name(content, version.version_no, lang) + ".pdf")
    response = Response(data, media_type=PDF, headers={"Content-Disposition": f"attachment; filename*=UTF-8''{name}"})
    _uncached(response)
    return response


@router.get("/public/share/{token}/challenge")
async def comment_challenge(token: Token, response: Response, session: Session, given: Pass = None) -> dict[str, Any]:
    _uncached(response)
    link, _, _ = await shares.open_link(session, token, given)
    if not link.allow_comments:
        raise problem(403, "comments-not-allowed", "The owner did not ask for comments")
    return challenges().generate_challenge(audience=str(link.id))


@router.post("/public/share/{token}/comments", status_code=status.HTTP_201_CREATED)
async def leave_comment(
    token: Token, body: CommentRequest, session: Session, later: BackgroundTasks, given: Pass = None
) -> dict[str, str]:
    link, _, version = await shares.open_link(session, token, given)
    await comments.leave(
        session,
        link,
        shares.shown_content(link, version.content),
        language=body.language,
        author=body.author,
        text=body.text,
        path=body.path,
        proposal=body.proposal,
        challenge=body.challenge_token,
        nonce=body.nonce,
    )
    later.add_task(_tell, link.owner_id, link.id, "comment")
    return {"status": "received"}


_NOTICES = {
    "opened": (
        {"fa": "لینک رزومه‌تان باز شد", "en": "Your résumé link was opened"},
        {"fa": "یکی از لینک‌های رزومهٔ شما برای اولین بار باز شد.", "en": "One of your links was opened for the first time."},
    ),
    "comment": (
        {"fa": "نظر جدید دربارهٔ رزومه", "en": "New comment on your résumé"},
        {"fa": "کسی دربارهٔ رزومه‌ای که با لینک دیده نظر نوشته است.", "en": "Somebody wrote about the résumé you shared by link."},
    ),
}


async def _tell(owner_id: str, link_id: uuid.UUID, what: Literal["opened", "comment"]) -> None:
    """Through Core, which knows how the person wants to be told. It says nothing about who or what."""
    title, body = _NOTICES[what]
    key = f"vitrin-share-{what}-{link_id}" + ("" if what == "opened" else f"-{uuid.uuid4()}")
    await open_work.notify(
        database().session_factory,
        user_id=owner_id, kind=f"vitrin-share-{what}", title=title, body=body, link=urls.web("/shares"), key=key
    )


# ---- comments, for the owner -----------------------------------------------------------------


@router.get("/share-comments")
async def list_comments(
    who: Sharer, session: Session, page: LongPaging, resume_id: uuid.UUID | None = None
) -> list[dict[str, Any]]:
    stmt = select(ShareComment).where(ShareComment.owner_id == who.sub).order_by(ShareComment.created_at.desc(), ShareComment.id)
    if resume_id:
        stmt = stmt.where(ShareComment.resume_id == resume_id)
    return [comments.view(row) for row in await session.scalars(page.of(stmt))]


@router.post("/share-comments/{comment_id}/accept")
async def accept_comment(comment_id: uuid.UUID, who: Sharer, _: Editor, session: Session) -> dict[str, Any]:
    return comments.view(
        await comments.accept(session, who.sub, comment_id, created_by="mcp" if who.agent else "user")
    )


@router.post("/share-comments/{comment_id}/close")
async def close_comment(comment_id: uuid.UUID, who: Sharer, session: Session) -> dict[str, Any]:
    comment = await comments.own(session, who.sub, comment_id)
    if comment.status == "open":
        comment.status = "closed"
    return comments.view(comment)
