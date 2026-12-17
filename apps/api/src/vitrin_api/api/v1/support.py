"""/v1/support/tickets for people, /v1/ops for Resana's staff (the ops scopes are staff only in Core)."""

import uuid
from datetime import UTC, datetime
from typing import Annotated, Any, Literal

import structlog
from fastapi import APIRouter, Depends, status
from py_common.errors import NotFoundException, problem
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select
from vitrin_api import open_work, urls
from vitrin_api.core_auth import Principal, require_person
from vitrin_api.db import Session, database
from vitrin_api.models import Page, PageReport, SupportTicket
from vitrin_api.services import pages
from vitrin_api.paging import Paging

log = structlog.get_logger()

router = APIRouter(prefix="/v1", tags=["Support & Operations"])

Person = Annotated[Principal, Depends(require_person("vitrin.resumes:read", human_only=True))]
OpsReader = Annotated[Principal, Depends(require_person("vitrin.ops:read", human_only=True))]
OpsWriter = Annotated[Principal, Depends(require_person("vitrin.ops:write", human_only=True))]


class SupportTicketCreate(BaseModel):
    email: EmailStr
    category: str = Field(min_length=1, max_length=50)
    subject: str = Field(min_length=1, max_length=255)
    message: str = Field(min_length=1, max_length=5000)


class Answer(BaseModel):
    answer: str = Field(min_length=1, max_length=5000)


class Suspend(BaseModel):
    reason: str = Field(min_length=3, max_length=500)


def ticket_view(ticket: SupportTicket) -> dict[str, Any]:
    return {
        "id": str(ticket.id),
        "category": ticket.category,
        "subject": ticket.subject,
        "message": ticket.message,
        "status": ticket.status,
        "answer": ticket.answer,
        "answered_at": ticket.answered_at.isoformat() if ticket.answered_at else None,
        "created_at": ticket.created_at.isoformat(),
    }


async def _notify(user_id: str, kind: str, title: dict[str, str], body: dict[str, str], path: str, key: str) -> bool:
    return await open_work.notify(
        database().session_factory,
        user_id=user_id, kind=kind, title=title, body=body, link=urls.web(path), key=key
    )


@router.post("/support/tickets", status_code=status.HTTP_201_CREATED)
async def create_ticket(body: SupportTicketCreate, who: Person, session: Session) -> dict[str, Any]:
    ticket = SupportTicket(id=uuid.uuid4(), owner_id=who.sub, status="open", **body.model_dump())
    session.add(ticket)
    return {"status": "success", "ticket_id": str(ticket.id)}


@router.get("/support/tickets")
async def my_tickets(who: Person, session: Session, page: Paging) -> list[dict[str, Any]]:
    rows = await session.scalars(
        page.of(
            select(SupportTicket)
            .where(SupportTicket.owner_id == who.sub)
            .order_by(SupportTicket.created_at.desc(), SupportTicket.id)
        )
    )
    return [ticket_view(t) for t in rows]


@router.get("/ops/tickets")
async def all_tickets(
    who: OpsReader, session: Session, state: Literal["open", "answered"] = "open"
) -> list[dict[str, Any]]:
    rows = await session.scalars(
        select(SupportTicket).where(SupportTicket.status == state).order_by(SupportTicket.created_at).limit(200)
    )
    return [{**ticket_view(t), "email": t.email} for t in rows]


@router.post("/ops/tickets/{ticket_id}/answer")
async def answer_ticket(ticket_id: uuid.UUID, body: Answer, who: OpsWriter, session: Session) -> dict[str, Any]:
    ticket = await session.get(SupportTicket, ticket_id, with_for_update=True)
    if ticket is None:
        raise NotFoundException("Ticket", str(ticket_id))
    ticket.answer, ticket.answered_by, ticket.answered_at = body.answer, who.sub, datetime.now(UTC)
    ticket.status = "answered"
    await session.commit()
    told = ticket.owner_id is not None and await _notify(
        ticket.owner_id,
        "vitrin-support-answered",
        {"fa": "به درخواست پشتیبانی شما جواب داده شد", "en": "Your support request was answered"},
        {"fa": "جواب را در صفحهٔ پشتیبانی ویترین بخوانید.", "en": "Read the answer on Vitrin's support page."},
        "/support",
        f"vitrin-ticket-{ticket.id}-{int(ticket.answered_at.timestamp())}",
    )
    return {**ticket_view(ticket), "notified": told}


@router.get("/ops/reports")
async def page_reports(who: OpsReader, session: Session) -> list[dict[str, Any]]:
    rows = await session.execute(
        select(PageReport, Page)
        .join(Page, Page.id == PageReport.page_id)
        .where(PageReport.status == "open")
        .order_by(PageReport.created_at)
        .limit(200)
    )
    return [
        {
            "id": str(report.id),
            "page_id": str(page.id),
            "username": page.username,
            "page_status": page.status,
            "reason": report.reason,
            "details": report.details,
            "created_at": report.created_at.isoformat(),
        }
        for report, page in rows
    ]


@router.post("/ops/reports/{report_id}/close")
async def close_report(report_id: uuid.UUID, who: OpsWriter, session: Session) -> dict[str, str]:
    report = await session.get(PageReport, report_id, with_for_update=True)
    if report is None:
        raise NotFoundException("Report", str(report_id))
    report.status = "closed"
    return {"id": str(report.id), "status": report.status}


@router.get("/ops/pages")
async def suspended_pages(who: OpsReader, session: Session) -> list[dict[str, Any]]:
    """The pages that are suspended now: closing a report must not hide the way back."""
    rows = await session.scalars(
        select(Page).where(Page.status == "suspended").order_by(Page.updated_at.desc()).limit(200)
    )
    return [
        {"id": str(p.id), "username": p.username, "reason": p.suspended_reason, "updated_at": p.updated_at.isoformat()}
        for p in rows
    ]


async def _page(session: Session, page_id: uuid.UUID) -> Page:
    page = await session.get(Page, page_id, with_for_update=True)
    if page is None:
        raise NotFoundException("Page", str(page_id))
    return page


@router.post("/ops/pages/{page_id}/suspend")
async def suspend_page(page_id: uuid.UUID, body: Suspend, who: OpsWriter, session: Session) -> dict[str, Any]:
    page = await _page(session, page_id)
    if page.status != "suspended":
        pages.unpublish(session, page, "suspended")
    page.suspended_reason = body.reason
    await session.commit()
    log.info("page_suspended", page_id=str(page.id), by=who.sub)
    told = await _notify(
        page.owner_id,
        "vitrin-page-suspended",
        {"fa": "صفحهٔ ویترین شما متوقف شد", "en": "Your Vitrin page was suspended"},
        {"fa": "دلیل و راه اعتراض را در ویترین ببینید.", "en": "See the reason and how to appeal in Vitrin."},
        "/page",
        f"vitrin-suspend-{page.id}-{int(page.updated_at.timestamp())}",
    )
    return {"id": str(page.id), "status": page.status, "notified": told}


@router.post("/ops/pages/{page_id}/restore")
async def restore_page(page_id: uuid.UUID, who: OpsWriter, session: Session) -> dict[str, Any]:
    """Lifts the suspension. The owner publishes again themselves."""
    page = await _page(session, page_id)
    if page.status != "suspended":
        raise problem(409, "page-not-suspended", "This page is not suspended")
    page.status, page.suspended_reason = "unpublished", None
    log.info("page_restored", page_id=str(page.id), by=who.sub)
    return {"id": str(page.id), "status": page.status}
