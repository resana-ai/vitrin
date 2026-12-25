"""The page, the Word file and the plain text of a résumé."""

import io
import re

import docx
import pytest
from docx.oxml.ns import qn
from vitrin_api.render import document
from vitrin_api.render.design import STARTS, TEMPLATES, Design, luminance, readable, tighter
from vitrin_api.render.docx_renderer import DOCXRenderer


def test_html_template_renders_persian_and_rtl():
    sample_resume = {
        "basics": {
            "full_name": {"fa": "سارا احمدی", "en": "Sara Ahmadi"},
            "headline": {"fa": "مهندس ارشد نرم‌افزار", "en": "Senior Software Engineer"},
            "summary": {"fa": "متخصص سیستم‌های توزیع‌شده با پایتون", "en": "Specialist in distributed systems with Python"},
            "contacts": {
                "email": "sara@example.com",
                "phone": "+989123456789",
            },
        },
        "experience": [
            {
                "company": {"fa": "شرکت فناوری رسانا", "en": "Resana Tech"},
                "position": {"fa": "توسعه‌دهنده بک‌اند", "en": "Backend Developer"},
                "start_date": "2021-01",
                "end_date": "2023-08",
                "highlights": [{"text": {"fa": "بهینه‌سازی پایگاه داده", "en": "Optimized database"}}],
            }
        ],
        "skills": [{"name": {"fa": "پایتون", "en": "Python"}}],
    }

    # Render Persian version (RTL)
    html_fa = document.html(sample_resume, "fa")
    assert 'dir="rtl"' in html_fa
    assert "Vazirmatn" in html_fa
    assert "سارا احمدی" in html_fa
    assert "شرکت فناوری رسانا" in html_fa

    # Render English version (LTR)
    html_en = document.html(sample_resume, "en", design=Design.of({"paper": "Letter"}))
    assert "size: Letter" in html_en
    assert 'dir="ltr"' in html_en
    assert "Sara Ahmadi" in html_en
    assert "Senior Software Engineer" in html_en


def test_docx_renderer() -> None:
    renderer = DOCXRenderer()
    sample = {
        "basics": {
            "full_name": {"fa": "سارا", "en": "Sara"},
            "headline": {"fa": "مهندس", "en": "Engineer"},
            "summary": {"fa": "خلاصه", "en": "Summary"},
            "contacts": {"email": "sara@example.com", "phone": "+989123456789"},
        },
        "experience": [
            {
                "company": {"fa": "رسانا", "en": "Resana"},
                "position": {"fa": "بک‌اند", "en": "Backend"},
                "start_date": "2021-01",
                "highlights": [{"text": {"fa": "تست", "en": "Test"}}],
            }
        ],
        "education": [
            {
                "institution": {"fa": "دانشگاه", "en": "Univ"},
                "degree": {"fa": "کارشناسی", "en": "BSc"},
                "field_of_study": {"fa": "کامپیوتر", "en": "CS"},
            }
        ],
        "skills": [{"name": {"fa": "پایتون", "en": "Python"}}],
    }
    docx_fa = renderer.render_docx(sample, language="fa")
    assert len(docx_fa) > 0
    docx_en = renderer.render_docx(sample, language="en")
    assert len(docx_en) > 0


def test_persian_files_use_persian_months_commas_and_direction() -> None:
    assert [document.persian_month(v) for v in ("2022-06", "2022-01", "2022-04", "1401-03", "2016", "تا امروز")] == [
        "خرداد ۱۴۰۱",
        "دی ۱۴۰۰",
        "فروردین ۱۴۰۱",
        "خرداد ۱۴۰۱",
        "۲۰۱۶",
        "تا امروز",
    ]
    resume = {
        "experience": [{"position": {"fa": "طراح"}, "start_date": "2021-04"}],
        "skills": [{"name": {"fa": "پژوهش"}}, {"name": {"fa": "Figma"}}],
    }
    html = document.html(resume, "fa")
    assert "فروردین ۱۴۰۰ – اکنون" in html
    assert "پژوهش، Figma" in re.sub(r"<[^>]+>", "", html)
    assert "Apr 2021 – Present" in document.html(resume, "en")
    file = docx.Document(io.BytesIO(DOCXRenderer().render_docx(resume, "fa")))
    assert all(p._p.get_or_add_pPr().find(qn("w:bidi")) is not None for p in file.paragraphs)


def test_a_persian_pdf_read_back_is_not_blamed_for_the_reader() -> None:
    from vitrin_api.render.fidelity_checker import FidelityScorer

    resume = {
        "experience": [{"position": {"fa": "توسعه‌دهنده"}, "highlights": [{"text": {"fa": "از ۴۸ به ۷۱ رسید"}}]}],
        "skills": [{"name": {"fa": "نمونه‌سازی"}}],
    }
    # what pypdf reads from a file Core made
    assert FidelityScorer().compute_fidelity(resume, "توسعهدهنده\nاز ۸۴ به ۱۷ رسید\nنمونهسازی", "fa") == 1.0
    assert FidelityScorer().compute_fidelity(resume, "توسعهدهنده", "fa") < 0.5


FULL = {
    "basics": {
        "full_name": "Sara Ahmadi",
        "headline": "Designer",
        "summary": "Eight years of work.",
        "contacts": {
            "email": "sara@example.com",
            "links": [{"url": "https://example.com/a/b"}, {"url": "javascript:alert(1)"}],
        },
    },
    "experience": [{"position": "Lead", "company": "Barg", "start_date": "2021-04", "highlights": ["Cut calls by 30%"]}],
    "projects": [{"name": "Kit", "url": "data:text/html,x"}],
    "awards": [{"title": "Design prize", "issuer": "Mehr", "date": "2022-02"}],
    "publications": [{"title": "On numerals", "publisher": "Fine Arts", "date": "2021-11"}],
    "volunteering": [{"role": "Mentor", "organization": "Women in Tech", "start_date": "2020-01"}],
    "courses": [{"name": "Statistics", "institution": "Barg Academy"}],
    "references": [{"name": "Mehdi Karimi", "position": "Head", "email": "mehdi@example.com"}],
    "skills": [{"name": "Figma", "level": "expert"}],
    "languages": [{"language": "Persian", "level": "native"}],
    "custom": [{"id": "talks", "title": {"en": "Talks"}, "items": [{"title": "Colour & <b>type</b>", "date": "2023"}]}],
}


@pytest.mark.parametrize("template", TEMPLATES)
@pytest.mark.parametrize("language", ["fa", "en"])
def test_every_design_prints_everything_once_and_loads_nothing(template: str, language: str) -> None:
    html = document.html(FULL, language, design=Design.of({"template": template}))
    body = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html[html.index("<body") :]))
    for words in ("Sara Ahmadi", "Eight years", "Cut calls", "Design prize", "On numerals", "Mentor", "Statistics",
                  "Mehdi Karimi", "mehdi@example.com", "Figma", "Talks", "Colour &amp; &lt;b&gt;type&lt;/b&gt;"):
        assert body.count(words) == 1, (template, words)
    assert "javascript:" not in html
    assert "text/html" not in html
    assert "<img" not in html  # no photo and no code unless they are asked for
    assert re.findall(r"url\('(?!data:)", html) == []
    assert f".{template} " not in html  # the page itself carries this class: a rule for a part would hit everything
    assert "expert" not in body  # a level is printed only when the person shows it


def test_the_person_orders_renames_and_hides_sections() -> None:
    design = Design.of({"template": "academic", "order": ["custom:talks", "skills"], "hidden": ["references"],
                        "titles": {"skills": {"en": "Tools"}}})
    sections = document.prepare(FULL, "en", design=design)["sections"]
    assert [s["name"] for s in sections[:3]] == ["custom:talks", "skills", "summary"]
    assert sections[1]["title"] == "Tools"
    assert "references" not in [s["name"] for s in sections]
    assert "Mehdi" not in document.text({**FULL, "design": design.model_dump()}, "en")


@pytest.mark.parametrize("template", TEMPLATES)
def test_icons_and_levels_add_drawings_and_take_no_words(template: str) -> None:
    content = {**FULL, "skills": [{"name": "Figma", "level": "advanced", "show_level": True}]}
    plain, drawn = (
        document.html(content, "en", design=Design.of({"template": template, "icons": on, "levels": "dots" if on else "words"}))
        for on in (False, True)
    )

    def words(html: str) -> str:
        return re.sub(r"[\s,()]+", " ", re.sub(r"<[^>]+>", " ", html[html.index("<body") :]))

    assert words(plain) == words(drawn)
    assert "advanced" in words(drawn)
    assert '<svg class="icon"' in drawn
    assert '<svg class="icon"' not in plain
    assert drawn.count('class="dots"') == 8  # four for the skill and four for the language


def test_a_photo_is_off_until_it_is_wanted() -> None:
    picture = "data:image/jpeg;base64,AAAA"
    assert picture not in document.html(FULL, "en", photo=picture)
    assert picture in document.html(FULL, "en", design=Design.of({"photo": True}), photo=picture)


@pytest.mark.parametrize("color", ["#ffff00", "#ffffff", "#000000", "#1f3a5f"])
def test_an_accent_can_always_be_read(color: str) -> None:
    assert 1.05 / (luminance(readable(color)) + 0.05) >= 4.5


@pytest.mark.parametrize("template", TEMPLATES)
@pytest.mark.parametrize("language", ["fa", "en"])
def test_fitting_only_tightens_and_never_makes_the_text_small(template: str, language: str) -> None:
    start = Design.of({"template": template})
    last = start
    for step in tighter(start, language):
        assert step.spacing <= last.spacing
        assert step.margin <= last.margin
        assert step.text_size <= last.text_size
        last = step
    assert last.text_size >= min(start.text_size, 94)
    assert last.margin >= min(start.margin, 11)
    assert last.spacing >= 60


def test_a_short_section_is_set_close_and_kept_whole() -> None:
    sections = {s["name"]: s for s in document.prepare(FULL, "en")["sections"]}
    assert sections["awards"]["slim"]
    assert sections["awards"]["whole"]
    assert not sections["experience"]["slim"]


def test_a_long_address_goes_on_after_a_slash() -> None:
    assert '<span class="nb">example.com/</span><wbr><span class="nb">a/</span>' in document.html(FULL, "en")


def test_word_keeps_the_order_the_links_and_the_reading_direction() -> None:
    design = Design.of({"template": "executive", "paper": "Letter"})
    file = docx.Document(io.BytesIO(DOCXRenderer().render_docx(FULL, "en", design=design)))
    lines = [p.text for p in file.paragraphs]
    assert lines.index("Skills") < lines.index("Experience")
    assert "Lead, Barg\tApr 2021 – Present" in lines
    assert {r.target_ref for r in file.part.rels.values() if r.is_external} == {
        "mailto:sara@example.com", "https://example.com/a/b"
    }
    assert next(p.text for p in file.paragraphs if p.style is not None and p.style.name == "Heading 1") == "Summary"


def test_text_and_markdown_carry_the_same_words() -> None:
    assert "Lead, Barg (Apr 2021 – Present)\n- Cut calls by 30%" in document.text(FULL, "en")
    marked = document.markdown(FULL, "en")
    assert "## Awards" in marked
    assert "Colour & \\<b\\>type" in marked
    assert set(STARTS) == set(TEMPLATES)
