"""/v1/next-steps: what the person could do next, with the evidence for it."""

import uuid
from typing import Annotated, Any

from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, Field
from vitrin_api.core_auth import Principal, require_person
from vitrin_api.db import Session
from vitrin_api.services import next_steps

router = APIRouter(prefix="/v1/next-steps", tags=["Next steps"])

Reader = Annotated[Principal, Depends(require_person("vitrin.resumes:read"))]
Writer = Annotated[Principal, Depends(require_person("vitrin.resumes:write", human_only=True))]


class StepKey(BaseModel):
    key: str = Field(pattern=r"^[a-z_]{3,30}:[0-9a-f:-]{8,80}$")


@router.get("")
async def list_next_steps(who: Reader, session: Session, resume_id: uuid.UUID | None = None) -> list[dict[str, Any]]:
    return (await next_steps.next_steps(session, who.sub, resume_id))[: next_steps.MOST]


@router.post("/put-away", status_code=status.HTTP_204_NO_CONTENT)
async def put_step_away(body: StepKey, who: Writer, session: Session) -> None:
    """Not useful: the step is not shown to this person again."""
    await next_steps.put_away(session, who.sub, body.key)
