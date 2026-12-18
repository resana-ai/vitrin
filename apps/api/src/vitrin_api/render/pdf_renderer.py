"""The one-column template that machines read. Core turns its HTML into the PDF (``services/exports.py``)."""

import re
from pathlib import Path
from typing import Any

import jinja2

MONTHS = "فروردین اردیبهشت خرداد تیر مرداد شهریور مهر آبان آذر دی بهمن اسفند".split()
_PERSIAN = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")
_DATE = re.compile(r"(\d{4})(?:-(\d{1,2}))?(?:-\d{1,2})?")


def persian_month(value: str) -> str:
    """ "2022-06" → "خرداد ۱۴۰۱", as the web shows it. A bare year and any words stay as written."""
    found = _DATE.fullmatch(value.strip())
    if not found or not found[2] or not 1 <= int(found[2]) <= 12:
        return value.strip().translate(_PERSIAN)
    year, month = int(found[1]), int(found[2])
    if year < 1600:  # written in the Persian calendar already
        return f"{MONTHS[month - 1]} {year}".translate(_PERSIAN)
    # the 15th of a month always falls in the Persian month that began nine or ten months away from it
    return f"{MONTHS[(month + 8) % 12]} {year - 621 - (month <= 3)}".translate(_PERSIAN)


TEMPLATE_DIR = Path(__file__).parent / "templates"
TITLES = {
    "fa": {
        "summary": "خلاصه حرفه‌ای",
        "experience": "سوابق کاری",
        "projects": "پروژه‌ها",
        "education": "تحصیلات",
        "certificates": "گواهی‌ها",
        "skills": "مهارت‌ها",
        "languages": "زبان‌ها",
    },
    "en": {
        "summary": "Professional Summary",
        "experience": "Work Experience",
        "projects": "Projects",
        "education": "Education",
        "certificates": "Certificates",
        "skills": "Skills",
        "languages": "Languages",
    },
}


class HTMLTemplateRenderer:
    """Renders structured bilingual resume into ATS-compliant HTML."""

    def __init__(self) -> None:
        self.env = jinja2.Environment(
            loader=jinja2.FileSystemLoader(str(TEMPLATE_DIR)),
            autoescape=jinja2.select_autoescape(["html", "xml"]),
        )

    def _resolve_lang(self, val: Any, lang: str) -> str:
        if isinstance(val, dict):
            return str(val.get(lang) or val.get("en") or val.get("fa") or "")
        return str(val) if val is not None else ""

    def prepare_context(self, resume: dict[str, Any], language: str = "fa", paper_size: str = "A4") -> dict[str, Any]:
        basics = resume.get("basics") or {}
        contacts = basics.get("contacts") or {}

        def say(value: Any) -> str:
            return self._resolve_lang(value, language)

        def rows(section: str) -> list[dict[str, Any]]:
            return [item for item in resume.get(section) or [] if isinstance(item, dict)]

        def points(item: dict[str, Any]) -> list[str]:
            texts = (say(h.get("text") if isinstance(h, dict) else h) for h in item.get("highlights") or [])
            return [t for t in texts if t]

        def when(value: Any) -> str:
            return persian_month(str(value or "")) if language == "fa" else str(value or "")

        def dates(item: dict[str, Any], *, open_end: bool = False) -> str:
            start, end = when(item.get("start_date")), when(item.get("end_date"))
            if start and not end and open_end:
                end = "اکنون" if language == "fa" else "Present"
            return " - ".join(d for d in (start, end) if d)

        def names(section: str, key: str) -> list[str]:
            found = (say(s.get(key) if isinstance(s, dict) else s) for s in resume.get(section) or [])
            return [name for name in found if name]

        links = [
            {"label": str(link.get("label") or link["url"]), "url": link["url"]}
            for link in contacts.get("links") or []
            if isinstance(link, dict) and str(link.get("url") or "").startswith(("https://", "http://"))
        ]
        location = contacts.get("location")
        return {
            "language": language,
            "paper_size": "Letter" if paper_size == "Letter" else "A4",
            "basics": {
                "full_name": say(basics.get("full_name")),
                "headline": say(basics.get("headline")),
                "summary": say(basics.get("summary")),
                "contacts": [
                    text
                    for text in (
                        str(contacts.get("email") or ""),
                        str(contacts.get("phone") or ""),
                        say(location.get("city")) if isinstance(location, dict) else say(location),
                    )
                    if text
                ],
                "links": links,
            },
            "experience": [
                {
                    "company": say(e.get("company")),
                    "position": say(e.get("position") or e.get("title")),
                    "dates": dates(e, open_end=True),
                    "highlights": points(e),
                }
                for e in rows("experience")
            ],
            "projects": [
                {"name": say(e.get("name")), "description": say(e.get("description")), "highlights": points(e)}
                for e in rows("projects")
            ],
            "education": [
                {
                    "institution": say(e.get("institution")),
                    "degree": " - ".join(t for t in (say(e.get("degree")), say(e.get("field_of_study"))) if t),
                    "dates": dates(e),
                }
                for e in rows("education")
            ],
            "certificates": [
                {
                    "name": say(e.get("name")),
                    "issuer": say(e.get("issuer")),
                    "date": when(e.get("issue_date")),
                }
                for e in rows("certificates")
            ],
            "skills": names("skills", "name"),
            "languages": names("languages", "language"),
            "comma": "، " if language == "fa" else ", ",
            "titles": TITLES["fa" if language == "fa" else "en"],
        }

    def render_html(self, resume: dict[str, Any], language: str = "fa", paper_size: str = "A4") -> str:
        return self.env.get_template("ats_classic.html").render(**self.prepare_context(resume, language, paper_size))

    def render_text(self, resume: dict[str, Any], language: str = "fa") -> str:
        """The same résumé as plain text, for forms that only take text."""
        c = self.prepare_context(resume, language)
        basics, titles = c["basics"], c["titles"]
        blocks = [
            [basics["full_name"], basics["headline"], " | ".join(basics["contacts"]), *(k["url"] for k in basics["links"])]
        ]
        if basics["summary"]:
            blocks.append([titles["summary"], basics["summary"]])
        for section in ("experience", "projects", "education", "certificates"):
            for index, item in enumerate(c[section]):
                head = " - ".join(
                    v for k, v in item.items() if k not in ("highlights", "description", "dates", "date") and v
                )
                when = item.get("dates") or item.get("date")
                lines = [titles[section]] if index == 0 else []
                lines += [f"{head} ({when})" if when else head, item.get("description", "")]
                blocks.append([*lines, *(f"- {h}" for h in item.get("highlights", []))])
        blocks.extend([titles[s], c["comma"].join(c[s])] for s in ("skills", "languages") if c[s])
        return "\n\n".join("\n".join(line for line in block if line) for block in blocks) + "\n"
