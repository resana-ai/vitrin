"""The design of a résumé, its pages as pictures, and portraits."""

import base64
import io
from typing import Any

import pytest
from api_doubles import CONTENT, FakeCore, auth, make_resume
from httpx import AsyncClient
from PIL import Image

pytestmark = pytest.mark.integration


def picture(size: tuple[int, int] = (1600, 1200), kind: str = "JPEG", **save: Any) -> bytes:
    out = io.BytesIO()
    Image.new("RGB", size, "#336699").save(out, kind, **save)
    return out.getvalue()


async def upload(api: AsyncClient, data: bytes, **headers: Any) -> Any:
    return await api.post("/v1/photos", files={"file": ("me.jpg", data, "image/jpeg")}, **headers)


async def test_a_photo_is_drawn_anew_without_what_the_camera_wrote(api: AsyncClient) -> None:
    exif = Image.Exif()
    exif[0x0112] = 6  # lies on its side
    exif[0x010E] = "SECRET PLACE"
    exif.get_ifd(0x8825)[1] = "N"
    sent = picture(exif=exif, comment=b"SECRET COMMENT")
    assert b"SECRET" in sent
    made = await upload(api, sent)
    assert made.status_code == 201, made.text
    assert (made.json()["width"], made.json()["height"]) == (540, 720)
    kept = await api.get(f"/v1/photos/{made.json()['id']}")
    assert kept.headers["content-type"] == "image/jpeg"
    assert b"SECRET" not in kept.content
    assert not Image.open(io.BytesIO(kept.content)).getexif()


async def test_what_is_no_picture_is_refused(api: AsyncClient) -> None:
    assert (await upload(api, b"<svg onload=alert(1)>")).status_code == 415
    assert (await upload(api, picture()[:500])).status_code == 415
    assert (await upload(api, picture(kind="GIF"))).status_code == 415
    assert (await upload(api, picture((60, 60)))).status_code == 422
    assert (await upload(api, picture((8000, 6000), "PNG"))).status_code == 413
    assert (await upload(api, b"0" * (8 * 1024 * 1024 + 1))).status_code == 413
    assert (await api.get("/v1/photos")).json() == []


async def test_ten_photos_are_kept_and_nobody_elses_is_seen(api: AsyncClient) -> None:
    small = picture((200, 200))
    ids = [(await upload(api, small)).json()["id"] for _ in range(10)]
    assert (await upload(api, small)).status_code == 409
    other = auth("usr_other")
    assert (await api.get(f"/v1/photos/{ids[0]}", headers=other)).status_code == 404
    assert (await api.delete(f"/v1/photos/{ids[0]}", headers=other)).status_code == 404
    assert (await api.get("/v1/photos", headers=other)).json() == []
    assert (await api.delete(f"/v1/photos/{ids[0]}")).status_code == 204
    assert (await upload(api, small)).status_code == 201


async def test_a_photo_is_printed_only_when_chosen_and_only_the_persons_own(api: AsyncClient, core: FakeCore) -> None:
    mine = (await upload(api, picture((200, 200)))).json()["id"]
    theirs = (await upload(api, picture((200, 200)), headers=auth("usr_other"))).json()["id"]
    seen = []
    for name, photo, on in (("One", mine, False), ("Two", mine, True), ("Three", theirs, True)):
        content = {**CONTENT, "basics": {**CONTENT["basics"], "full_name": name, "photo": photo}, "design": {"photo": on}}
        resume = (await api.post("/v1/resumes", json={"title": "R", "content": content})).json()
        assert (await api.get(f"/v1/resumes/{resume['id']}/preview")).status_code == 200
        html = core.named("/documents/render")[-1]["html"]
        assert name in html
        seen.append("data:image/jpeg" in html)
    assert seen == [False, True, False]


@pytest.mark.parametrize(
    "design",
    [
        {"template": "fancy"},
        {"accent": "red;} body{display:none"},
        {"font": "Kalameh"},
        {"text_size": 10},
        {"order": ["secrets"]},
        {"script": "x"},
        {"titles": {"skills": {"fa": "م" * 61}}},
        "classic",
    ],
)
async def test_a_wrong_design_is_refused(api: AsyncClient, design: Any) -> None:
    answer = await api.post("/v1/resumes", json={"title": "R", "content": {**CONTENT, "design": design}})
    assert answer.status_code == 422, answer.text


async def test_new_sections_are_checked_too(api: AsyncClient) -> None:
    async def status(**more: Any) -> int:
        return (await api.post("/v1/resumes", json={"title": "R", "content": {**CONTENT, **more}})).status_code

    assert await status(awards=[{"title": "Prize"}], custom=[{"id": "a", "title": "T", "items": []}]) == 201
    assert await status(awards="Prize") == 422
    assert await status(custom=[{"id": "a"}, {"id": "a"}]) == 422
    assert await status(custom=[{"id": "../x"}]) == 422
    assert await status(custom=[{"id": str(i)} for i in range(9)]) == 422


async def test_the_preview_shows_the_pages_of_the_file(api: AsyncClient, core: FakeCore) -> None:
    core.length = lambda html: 2
    resume = await make_resume(api)
    path = f"/v1/resumes/{resume['id']}/preview"
    shown = (await api.get(path, params={"language": "en"})).json()
    assert shown["count"] == len(shown["pages"]) == 2
    assert shown["can_fit"]
    assert "Sara Ahmadi" in shown["text"]
    head, data = shown["pages"][0]["image"].split(",")
    assert head == "data:image/webp;base64"
    assert Image.open(io.BytesIO(base64.b64decode(data))).width == 1000
    assert core.files == {}  # nothing is stored for a look
    drawn = len(core.named("/documents/render"))
    await api.get(path, params={"language": "en"})
    assert len(core.named("/documents/render")) == drawn
    assert (await api.get(path, headers=auth("usr_other"))).status_code == 404
    old = resume["current_version"]["id"]
    assert (await api.get(path, params={"version_id": old})).status_code == 200
    second = await make_resume(api)
    assert (await api.get(f"/v1/resumes/{second['id']}/preview", params={"version_id": old})).status_code == 404


async def test_without_core_the_preview_says_so(api: AsyncClient, core: FakeCore) -> None:
    core.down.add("/documents")
    content = {**CONTENT, "basics": {"full_name": "Only here"}}
    resume = (await api.post("/v1/resumes", json={"title": "R", "content": content})).json()
    answer = await api.get(f"/v1/resumes/{resume['id']}/preview")
    assert (answer.status_code, answer.json()["type"].rsplit("/", 1)[-1]) == (503, "preview-unavailable")


async def test_fitting_proposes_the_mildest_change_and_stores_nothing(api: AsyncClient, core: FakeCore) -> None:
    resume = await make_resume(api)
    path = f"/v1/resumes/{resume['id']}/fit"
    core.length = lambda html: 1 if "margin: 14mm" in html or "margin: 11mm" in html or "margin: 13mm" in html else 2
    offered = (await api.post(path)).json()
    assert offered == {"text_size": 98, "spacing": 76, "margin": 14}
    assert len(core.named("/documents/render")) <= 4
    assert (await api.get(f"/v1/resumes/{resume['id']}")).json()["version"] == 1
    core.length = lambda html: 2
    refused = await api.post(path)
    assert (refused.status_code, refused.json()["type"].rsplit("/", 1)[-1]) == (422, "does-not-fit")


async def test_the_file_carries_the_design_the_name_and_the_version(api: AsyncClient, core: FakeCore) -> None:
    content = {**CONTENT, "design": {"template": "timeline", "paper": "Letter"}}
    resume = (await api.post("/v1/resumes", json={"title": "R", "content": content})).json()
    made = (await api.post("/v1/exports", json={"resume_id": resume["id"], "language": "en"})).json()
    sent = core.named("/documents/render")[-1]
    assert sent["title"] == "Sara Ahmadi - version 1"
    assert 'class="timeline"' in sent["html"]
    assert made["paper_size"] == "Letter"
