"""Exercise the source download through the API, independently of Core's HTML-to-PDF path."""

import asyncio
import os
import shutil
import subprocess
from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory

import pytest
from api_doubles import CONTENT, FakeCore
from httpx import AsyncClient
from pypdf import PdfReader

pytestmark = pytest.mark.integration

PORTFOLIO = "https://example.org/demo_a?id=2&team=R%26D#details"


@pytest.fixture(params=["en", "fa"])
async def tex_file(request: pytest.FixtureRequest, api: AsyncClient, core: FakeCore) -> bytes:
    content = deepcopy(CONTENT)
    content["basics"]["contacts"]["phone"] = "+12025550144"
    content["basics"]["contacts"]["links"] = [{"label": "Site", "url": PORTFOLIO}]
    content["basics"]["summary"] = {
        "en": "Shipped 40% more with R&D, C# and C++.",
        "fa": "افزایش چهل درصدی کارایی سامانه",
    }
    content["experience"][0]["position"]["fa"] = "برنامه‌نویس"
    content["experience"][0]["company"]["fa"] = "نمونه"
    content["experience"][0]["highlights"][0]["text"]["fa"] = "پاسخ به پرسش‌های پشتیبانی"
    resume = await api.post("/v1/resumes", json={"title": "PDF check", "content": content})
    assert resume.status_code == 201, resume.text
    response = await api.post(
        "/v1/exports",
        json={"resume_id": resume.json()["id"], "format": "tex", "language": request.param},
    )
    assert response.status_code == 201, response.text
    assert response.json()["status"] == "completed"
    assert not core.named("/documents/render")
    (data,) = core.files.values()
    assert CONTENT["basics"]["full_name"][request.param] in data.decode()
    return data


def test_tex_export_preserves_the_actual_link_target(tex_file: bytes) -> None:
    assert rb"\href{https://example.org/demo_a?id=2\&team=R\%26D\#details}" in tex_file


def _check_pdf(source: bytes) -> None:
    engine = shutil.which("xelatex")
    assert engine, "Install XeLaTeX, XePersian and Vazirmatn for this check"
    with TemporaryDirectory(prefix="vitrin-tex-") as private:
        folder = Path(private)
        (folder / "resume.tex").write_bytes(source)
        result = subprocess.run(  # noqa: S603 - fixed synthetic fixture only
            [
                engine,
                "-no-shell-escape",
                "-halt-on-error",
                "-interaction=nonstopmode",
                "resume.tex",
            ],
            cwd=folder,
            timeout=45,
            capture_output=True,
            check=False,
        )
        assert result.returncode == 0, (result.stdout + result.stderr)[-1500:].decode(
            errors="replace"
        )
        assert b"Missing character:" not in (folder / "resume.log").read_bytes()
        doc = PdfReader(folder / "resume.pdf")
        assert len(doc.pages) == 1
        page = doc.pages[0]
        assert abs(float(page.mediabox.width) - 595.28) < 1
        assert abs(float(page.mediabox.height) - 841.89) < 1
        urls = {
            entry.get_object()["/A"]["/URI"]
            for entry in page.get("/Annots", [])
            if entry.get_object().get("/A", {}).get("/S") == "/URI"
        }
        assert {PORTFOLIO, "tel:+12025550144", "mailto:sara@example.com"} <= urls


@pytest.mark.skipif(
    os.getenv("VITRIN_TEST_XELATEX") != "1",
    reason="Enable VITRIN_TEST_XELATEX in an offline TeX environment",
)
async def test_tex_export_compiles_and_preserves_pdf_links(tex_file: bytes) -> None:
    await asyncio.to_thread(_check_pdf, tex_file)
