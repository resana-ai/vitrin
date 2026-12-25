"""Unit tests for LaTeX resume rendering, and parameterization."""

import shutil
import subprocess
from pathlib import Path
from types import SimpleNamespace
from typing import Any

import pytest
from vitrin_ai.pipeline.resume_builder import ResumeBuilderPipeline
from vitrin_api.render.latex_renderer import LaTeXResumeRenderer, latex_escape, sanitize_data_for_latex


def test_latex_escape() -> None:
    raw_str = "Python & C++ with 100% test coverage and $500 budget #dev _test_ {ok}"
    escaped = latex_escape(raw_str)
    assert r"\&" in escaped
    assert r"\%" in escaped
    assert r"\$" in escaped
    assert r"\#" in escaped
    assert r"\_" in escaped
    assert r"\{" in escaped
    assert r"\}" in escaped


def test_sanitize_data_for_latex_preserves_urls() -> None:
    sanitized = sanitize_data_for_latex({
        "personal": {
            "name": "Jane & Doe",
            "email": "jane_doe@example.com",
            "website": "https://example.com/a_b",
        },
        "skills": ["C++ & Python 100%"],
    })
    assert sanitized["personal"]["name"] == r"Jane \& Doe"
    assert sanitized["personal"]["email"] == "jane_doe@example.com"
    assert sanitized["personal"]["website"] == "https://example.com/a_b"
    assert sanitized["skills"] == [r"C++ \& Python 100\%"]


def test_an_address_cannot_carry_latex_commands() -> None:
    sanitized = sanitize_data_for_latex({"website": r"example.com}\input{/etc/passwd}"})
    assert sanitized["website"] == "example.com/input/etc/passwd"


def test_a_photo_path_from_a_resume_is_never_opened(tmp_path: Path) -> None:
    picture = tmp_path / "photo.png"
    picture.write_bytes(b"x")
    tex = LaTeXResumeRenderer().render_latex({"personal": {"name": "Jane Doe", "photo": str(picture)}})
    assert "includegraphics" not in tex
    assert str(picture) not in tex


def test_normalize_profile_to_latex() -> None:
    vitrin_profile = {
        "basics": {
            "full_name": {"fa": "علی رضایی", "en": "Ali Rezaei"},
            "headline": {"fa": "مهندس نرم‌افزار", "en": "Software Engineer"},
            "summary": {"fa": "خلاصه", "en": "Summary text"},
            "contacts": {"email": "ali@example.com", "phone": "+989123456789"},
        },
        "experience": [
            {
                "company": {"fa": "رسانا", "en": "Resana"},
                "position": {"fa": "بک‌اند", "en": "Backend"},
                "start_date": "2021",
                "end_date": "Present",
                "highlights": [{"text": {"fa": "تست", "en": "Optimized latency"}}],
            }
        ],
        "skills": [{"name": {"fa": "پایتون", "en": "Python"}}],
        "education": [
            {
                "institution": {"fa": "دانشگاه تهران", "en": "University of Tehran"},
                "degree": {"fa": "کارشناسی", "en": "B.Sc."},
            }
        ],
    }

    norm_en = ResumeBuilderPipeline.normalize_profile_to_latex(vitrin_profile, language="en")
    assert norm_en["personal"]["name"] == "Ali Rezaei"
    assert norm_en["personal"]["title"] == "Software Engineer"
    assert norm_en["experience"][0]["company"] == "Resana"
    assert norm_en["skills"][0]["items"][0] == "Python"
    assert norm_en["education"][0]["institution"] == "University of Tehran"


def test_latex_renderer_compilation_and_parameters(monkeypatch: pytest.MonkeyPatch) -> None:
    renderer = LaTeXResumeRenderer()
    sample_data: dict[str, Any] = {
        "personal": {
            "name": "Jane Doe",
            "title": "Principal Architect",
            "email": "jane@example.com",
            "phone": "+1 (555) 123-4567",
            "location": "San Francisco, CA",
            "summary": "Proven leader specializing in distributed cloud computing.",
        },
        "experience": [
            {
                "title": "Staff Engineer",
                "company": "Tech Innovations",
                "start_date": "2021",
                "end_date": "Present",
                "highlights": [
                    "Designed event-driven streaming architecture.",
                    "Improved system throughput by 35% with Zero-Downtime deployment.",
                ],
            }
        ],
        "education": [
            {
                "degree": "B.S. Computer Engineering",
                "institution": "Stanford University",
                "start_date": "2015",
                "end_date": "2019",
            }
        ],
        "skills": [
            {"category": "Cloud & Distributed", "items": ["AWS", "Docker", "Kubernetes", "PostgreSQL"]}
        ],
    }

    # Always verify Jinja template rendering across variants, fonts, colors, and section ordering
    tex_classic = renderer.render_latex(
        sample_data,
        accent_color="0F766E",
        font_family="serif",
        layout_variant="classic",
    )
    assert "0F766E" in tex_classic
    assert "Jane Doe" in tex_classic

    tex_modern = renderer.render_latex(
        sample_data,
        accent_color="BE123C",
        font_family="mono",
        layout_variant="modern",
    )
    assert "BE123C" in tex_modern

    tex_twocol = renderer.render_latex(
        sample_data,
        accent_color="4338CA",
        font_family="sans",
        layout_variant="two_column",
        section_order=["skills", "experience", "education", "summary"],
    )
    assert "4338CA" in tex_twocol

    # If pdflatex/pdftoppm are absent (e.g. standard CI runners), mock subprocess execution
    has_pdflatex = shutil.which("pdflatex") is not None or Path(
        r"C:\Program Files\MiKTeX\miktex\bin\x64\pdflatex.exe"
    ).exists()
    recorded_calls: list[list[str]] = []

    if not has_pdflatex:
        monkeypatch.setattr(
            shutil,
            "which",
            lambda name: f"/usr/bin/{name}" if name in ("pdflatex", "pdftoppm") else None,
        )

        def fake_run(cmd: list[str], **kwargs: Any) -> SimpleNamespace:
            recorded_calls.append(cmd)
            cwd = Path(kwargs["cwd"])
            if "pdflatex" in cmd[0]:
                (cwd / "resume.pdf").write_bytes(b"%PDF-1.4\n" + b"0" * 6000)
            elif "pdftoppm" in cmd[0]:
                (cwd / "preview-1.png").write_bytes(b"\x89PNG\r\n\x1a\n" + b"0" * 6000)
            return SimpleNamespace(returncode=0, stdout="", stderr="")

        monkeypatch.setattr(subprocess, "run", fake_run)

    # Test classic layout with custom accent color and serif font
    pdf_classic = renderer.render_pdf(
        sample_data,
        accent_color="0F766E",
        font_family="serif",
        layout_variant="classic",
    )
    assert len(pdf_classic) > 5000

    # Test modern layout with mono font
    pdf_modern = renderer.render_pdf(
        sample_data,
        accent_color="BE123C",
        font_family="mono",
        layout_variant="modern",
    )
    assert len(pdf_modern) > 5000

    # Test two_column layout with custom section order (requires 2 passes)
    calls_before_twocol = len(recorded_calls)
    pdf_twocol = renderer.render_pdf(
        sample_data,
        accent_color="4338CA",
        font_family="sans",
        layout_variant="two_column",
        section_order=["skills", "experience", "education", "summary"],
    )
    assert len(pdf_twocol) > 5000
    if not has_pdflatex:
        assert len(recorded_calls) - calls_before_twocol == 2

    # Test preview PNG generation
    png_preview = renderer.render_preview_png(pdf_classic)
    assert png_preview is not None
    assert len(png_preview) > 5000
