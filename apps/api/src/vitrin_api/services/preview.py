"""The pages of a résumé as pictures. They are drawn from the very PDF that a download gives."""

import asyncio
import base64
import hashlib
import io
import threading
import time
import uuid
import zipfile
from collections import OrderedDict
from typing import Any

import pypdfium2 as pdfium
from py_common.errors import problem
from sqlalchemy.ext.asyncio import AsyncSession

from vitrin_api.core_client import CoreError, get_core_client
from vitrin_api.render import document
from vitrin_api.render.design import Design, tighter
from vitrin_api.services import photos

MAX_PAGES = 8
WIDTH = 1000  # pixels: sharp on a phone and on half a wide screen
KEEP, KEEP_SECONDS = 32, 600
SMALL_OVERFLOW = 0.35
_POINTS = 72 / 25.4
_pdfium = threading.Lock()  # PDFium is not thread safe
_kept: OrderedDict[str, tuple[float, bytes, dict[str, Any]]] = OrderedDict()


async def pdf(html: str, language: str) -> bytes:
    """The file, made by Core and kept nowhere."""
    try:
        made = await get_core_client().call(
            "POST",
            "/documents/render",
            key=str(uuid.uuid4()),  # Core refuses a render without one
            timeout=60,
            headers={"Accept": "application/pdf"},
            json={"html": html, "title": "resume", "locale": language},
        )
    except CoreError as exc:
        raise problem(503, "preview-unavailable", "The pages could not be drawn right now. Try again later.") from exc
    if not isinstance(made, bytes) or not made.startswith(b"%PDF-"):
        raise problem(503, "preview-unavailable", "The pages could not be drawn right now. Try again later.")
    return made


def _filled(page: Any, margin: float) -> float:
    """How far down the text goes, as a share of the space between the margins. Page numbers do not count."""
    text = page.get_textpage()
    height, low = page.get_height(), page.get_height()
    for index in range(text.count_rects()):
        _, bottom, _, _ = text.get_rect(index)
        if bottom >= margin - 1:
            low = min(low, bottom)
    return float(min(1.0, max(0.0, (height - margin - low) / (height - 2 * margin))))


def measure(data: bytes, margin: int) -> tuple[int, float]:
    with _pdfium:
        file = pdfium.PdfDocument(data)
        try:
            return len(file), _filled(file[len(file) - 1], margin * _POINTS)
        finally:
            file.close()


def _picture(page: Any, width: int) -> str:
    drawn = page.render(scale=width / page.get_width()).to_pil().convert("RGB")
    out = io.BytesIO()
    drawn.save(out, "WEBP", quality=82, method=3)
    return "data:image/webp;base64," + base64.b64encode(out.getvalue()).decode()


def _draw(data: bytes) -> list[dict[str, Any]]:
    with _pdfium:
        file = pdfium.PdfDocument(data)
        try:
            return [
                {
                    "width": round(file[i].get_width()),
                    "height": round(file[i].get_height()),
                    "image": _picture(file[i], WIDTH),
                }
                for i in range(min(len(file), MAX_PAGES))
            ]
        finally:
            file.close()


def pictures(data: bytes) -> tuple[bytes, str, str]:
    """``(file, ending, type)``: a PNG for one page, a ZIP of them for more."""
    drawn = []
    with _pdfium:
        file = pdfium.PdfDocument(data)
        try:
            for i in range(min(len(file), MAX_PAGES)):
                out = io.BytesIO()
                file[i].render(scale=200 / 72).to_pil().convert("RGB").save(out, "PNG", optimize=True)
                drawn.append(out.getvalue())
        finally:
            file.close()
    if len(drawn) == 1:
        return drawn[0], "png", "image/png"
    packed = io.BytesIO()
    with zipfile.ZipFile(packed, "w") as archive:
        for number, picture in enumerate(drawn, 1):
            archive.writestr(f"page-{number}.png", picture)
    return packed.getvalue(), "zip", "application/zip"


async def pages(session: AsyncSession, owner_id: str, content: dict[str, Any], language: str) -> dict[str, Any]:
    return (await look(session, owner_id, content, language))[1]


async def look(
    session: AsyncSession, owner_id: str, content: dict[str, Any], language: str
) -> tuple[bytes, dict[str, Any]]:
    """The file, and ``pages`` as pictures, ``text`` for those who listen, and whether a little more would fit on one page."""
    design = Design.lenient(content.get("design"))
    photo = await photos.inlined(session, owner_id, content) if design.photo else None
    html = document.html(content, language, design=design, photo=photo)
    key = hashlib.sha256(html.encode()).hexdigest()
    now = time.monotonic()
    for old in [k for k, (until, _, _) in _kept.items() if until < now]:
        _kept.pop(old, None)
    if key in _kept:
        _kept.move_to_end(key)
        return _kept[key][1:]
    await session.commit()  # no connection waits on the renderer
    data = await pdf(html, language)
    count, filled = await asyncio.to_thread(measure, data, design.margin)
    made = {
        "pages": await asyncio.to_thread(_draw, data),
        "count": count,
        "filled": round(filled, 2),
        "can_fit": count == 2 and filled <= SMALL_OVERFLOW,
        "text": document.text(content, language),
    }
    _kept[key] = (now + KEEP_SECONDS, data, made)
    while len(_kept) > KEEP:
        _kept.popitem(last=False)
    return data, made


async def fit(session: AsyncSession, owner_id: str, content: dict[str, Any], language: str) -> dict[str, Any]:
    """The mildest change of size and spacing that puts the résumé on one page. Nothing is stored."""
    design = Design.lenient(content.get("design"))
    photo = await photos.inlined(session, owner_id, content) if design.photo else None
    await session.commit()

    async def fits(candidate: Design) -> bool:
        data = await pdf(document.html(content, language, design=candidate, photo=photo), language)
        return (await asyncio.to_thread(measure, data, candidate.margin))[0] == 1

    steps = tighter(design, language)
    if not steps or not await fits(steps[-1]):
        raise problem(422, "does-not-fit", "It does not fit on one page without becoming hard to read")
    low, high = 0, len(steps) - 1  # each step is tighter than the one before, and the last one fits
    while low < high:
        middle = (low + high) // 2
        if await fits(steps[middle]):
            high = middle
        else:
            low = middle + 1
    chosen = steps[high]
    return {"text_size": chosen.text_size, "spacing": chosen.spacing, "margin": chosen.margin}
