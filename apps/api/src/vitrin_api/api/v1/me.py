"""/v1/me: the signed-in person, a copy of what Vitrin keeps about them, and its removal."""

from typing import Annotated, Any

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from vitrin_api import privacy
from vitrin_api.core_auth import CurrentPrincipal, Principal, require_person
from vitrin_api.core_client import get_core_client
from vitrin_api.db import Session, database

router = APIRouter(prefix="/v1/me", tags=["Account"])

Person = Annotated[Principal, Depends(require_person("vitrin.resumes:write", human_only=True))]


class Workspace(BaseModel):
    id: str
    name: str


class Me(BaseModel):
    id: str
    name: str
    org_id: (
        str | None
    )  # the chosen workspace, whose plan counts; without one it is the person's own free plan
    orgs: list[Workspace]
    is_staff: bool


@router.get("")
async def get_me(principal: CurrentPrincipal) -> Me:
    person = await get_core_client().user(principal.sub)
    orgs = [Workspace(id=o["id"], name=o["name"]) for o in person.get("orgs") or []]
    return Me(
        id=principal.sub,
        name=person.get("name") or principal.name or "",
        org_id=principal.org_id if any(o.id == principal.org_id for o in orgs) else None,
        orgs=orgs,
        is_staff=(
            principal.is_human
            and "vitrin.ops:write" in principal.scopes
            and await get_core_client().staff_permitted(
                principal.token, principal.sub, "vitrin.ops:write"
            )
        ),
    )


@router.get("/export")
async def export_my_data(who: Person, session: Session) -> dict[str, Any]:
    return await privacy.collect(session, who.sub)


@router.delete("/data")
async def delete_my_data(who: Person) -> dict[str, int]:
    """Everything in Vitrin, at once and for good. The Resana account itself stays."""
    return await privacy.erase(database().session_factory, who.sub)
