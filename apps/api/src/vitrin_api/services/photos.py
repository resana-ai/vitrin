"""Portraits: checked, turned upright, made small and drawn anew, so nothing hidden in the upload is kept."""

import asyncio
import base64
import io
import uuid
import warnings
from typing import Any

from PIL import Image, ImageOps, UnidentifiedImageError
from py_common.errors import NotFoundException, problem
from sqlalchemy import func, select, text
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import undefer

from vitrin_api.models import Photo

MAX_BYTES = 8 * 1024 * 1024
MAX_PIXELS = 40_000_000
MAX_KEPT = 10
SIDE = 720


def redraw(data: bytes) -> tuple[bytes, int, int]:
    """``(jpeg, width, height)``. Location, camera, comments and colour profile stay behind."""
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(io.BytesIO(data), formats=("JPEG", "PNG", "WEBP")) as opened:
                if opened.width * opened.height > MAX_PIXELS:  # known from the header, before anything is unpacked
                    raise problem(413, "photo-too-large", "The picture has too many pixels")
                if min(opened.size) < 100:
                    raise problem(422, "photo-too-small", "The picture must be at least 100 pixels on each side")
                opened.draft("RGB", (2 * SIDE, 2 * SIDE))  # a JPEG is unpacked small at once
                upright = ImageOps.exif_transpose(opened).convert("RGBA")
    except (UnidentifiedImageError, OSError, ValueError, SyntaxError, Image.DecompressionBombError, Warning) as exc:
        raise problem(415, "photo-not-readable", "Send a JPEG, PNG or WebP picture") from exc
    upright.thumbnail((SIDE, SIDE))
    paper = Image.new("RGB", upright.size, "white")
    paper.paste(upright, mask=upright.getchannel("A"))
    out = io.BytesIO()
    paper.save(out, "JPEG", quality=86, optimize=True)
    return out.getvalue(), paper.width, paper.height


async def add(session: AsyncSession, owner_id: str, data: bytes) -> Photo:
    if len(data) > MAX_BYTES:
        raise problem(413, "photo-too-large", "The picture is larger than 8 MB")
    jpeg, width, height = await asyncio.to_thread(redraw, data)
    await session.execute(text("SELECT pg_advisory_xact_lock(hashtextextended(:k, 0))"), {"k": f"photo:{owner_id}"})
    kept = await session.scalar(select(func.count()).select_from(Photo).where(Photo.owner_id == owner_id))
    if (kept or 0) >= MAX_KEPT:
        raise problem(409, "too-many-photos", f"Delete a picture first: {MAX_KEPT} can be kept", limit=MAX_KEPT)
    photo = Photo(id=uuid.uuid4(), owner_id=owner_id, width=width, height=height, jpeg=jpeg)
    session.add(photo)
    await session.flush()
    return photo


async def own(session: AsyncSession, owner_id: str, photo_id: uuid.UUID) -> Photo:
    photo = await session.scalar(
        select(Photo).options(undefer(Photo.jpeg)).where(Photo.id == photo_id, Photo.owner_id == owner_id)
    )
    if photo is None:
        raise NotFoundException("Photo", str(photo_id))
    return photo


async def inlined(session: AsyncSession, owner_id: str, content: dict[str, Any]) -> str | None:
    """The picture a résumé names, as part of its document. Somebody else's, or a deleted one, is no picture."""
    try:
        photo = await own(session, owner_id, uuid.UUID(str((content.get("basics") or {}).get("photo"))))
    except (ValueError, NotFoundException):
        return None
    return "data:image/jpeg;base64," + base64.b64encode(photo.jpeg).decode()
