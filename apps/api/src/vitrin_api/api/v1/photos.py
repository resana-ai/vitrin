"""/v1/photos: the person's own portraits. A résumé names one in ``basics.photo``."""

import uuid
from typing import Annotated, Any

from fastapi import APIRouter, Depends, File, Response, UploadFile, status
from sqlalchemy import select
from vitrin_api.core_auth import Principal, require_person
from vitrin_api.db import Session
from vitrin_api.limits import limited
from vitrin_api.models import Photo
from vitrin_api.services import photos

router = APIRouter(prefix="/v1/photos", tags=["Photos"])

Reader = Annotated[Principal, Depends(require_person("vitrin.resumes:read", human_only=True))]
Writer = Annotated[Principal, Depends(require_person("vitrin.resumes:write", human_only=True))]


def view(photo: Photo) -> dict[str, Any]:
    return {
        "id": str(photo.id),
        "width": photo.width,
        "height": photo.height,
        "created_at": photo.created_at.isoformat(),
    }


@router.post("", status_code=status.HTTP_201_CREATED, dependencies=[Depends(limited("files"))])
async def add_photo(who: Writer, session: Session, file: Annotated[UploadFile, File()]) -> dict[str, Any]:
    """JPEG, PNG or WebP up to 8 MB. It is made small, and what the camera wrote into it is not kept."""
    return view(await photos.add(session, who.sub, await file.read(photos.MAX_BYTES + 1)))


@router.get("")
async def list_photos(who: Reader, session: Session) -> list[dict[str, Any]]:
    rows = await session.scalars(
        select(Photo).where(Photo.owner_id == who.sub).order_by(Photo.created_at.desc()).limit(photos.MAX_KEPT)
    )
    return [view(photo) for photo in rows]


@router.get("/{photo_id}", response_class=Response, responses={200: {"content": {"image/jpeg": {}}}})
async def get_photo(photo_id: uuid.UUID, who: Reader, session: Session) -> Response:
    photo = await photos.own(session, who.sub, photo_id)
    return Response(photo.jpeg, media_type="image/jpeg", headers={"Cache-Control": "private, max-age=3600"})


@router.delete("/{photo_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_photo(photo_id: uuid.UUID, who: Writer, session: Session) -> None:
    """Résumés that named it are printed without a picture from now on."""
    await session.delete(await photos.own(session, who.sub, photo_id))
