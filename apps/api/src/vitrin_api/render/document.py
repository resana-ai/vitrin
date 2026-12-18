"""A résumé as a page. One HTML document per design is the only source of the preview, the PDF and the pictures;
Core turns it into the PDF. Word, text and Markdown files are made from the same prepared content."""

import base64
import functools
import re
from pathlib import Path
from typing import Any

import jinja2
import segno
from markupsafe import Markup, escape

from vitrin_api.render import design as looks
from vitrin_api.render.design import SECTIONS, Design, without_hidden_lines
from vitrin_api.render.icons import icon

HERE = Path(__file__).parent
MONTHS = "فروردین اردیبهشت خرداد تیر مرداد شهریور مهر آبان آذر دی بهمن اسفند".split()
MONTHS_EN = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
_PERSIAN = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")
_DATE = re.compile(r"(\d{4})(?:-(\d{1,2}))?(?:-\d{1,2})?")

TITLES = {
    "fa": {
        "summary": "خلاصه",
        "experience": "سوابق کاری",
        "projects": "پروژه‌ها",
        "education": "تحصیلات",
        "certificates": "گواهی‌ها",
        "courses": "دوره‌ها",
        "awards": "جایزه‌ها",
        "publications": "مقاله‌ها و انتشارات",
        "volunteering": "کار داوطلبانه",
        "skills": "مهارت‌ها",
        "languages": "زبان‌ها",
        "references": "معرف‌ها",
    },
    "en": {
        "summary": "Summary",
        "experience": "Experience",
        "projects": "Projects",
        "education": "Education",
        "certificates": "Certificates",
        "courses": "Courses",
        "awards": "Awards",
        "publications": "Publications",
        "volunteering": "Volunteering",
        "skills": "Skills",
        "languages": "Languages",
        "references": "References",
    },
}
LEVELS = {
    "fa": {
        "beginner": "مقدماتی",
        "intermediate": "متوسط",
        "advanced": "پیشرفته",
        "expert": "حرفه‌ای",
        "fluent": "روان",
        "native": "زبان مادری",
    },
    "en": {
        "beginner": "beginner",
        "intermediate": "intermediate",
        "advanced": "advanced",
        "expert": "expert",
        "fluent": "fluent",
        "native": "native",
    },
}
GRADES = {"beginner": 1, "intermediate": 2, "advanced": 3, "fluent": 3, "expert": 4, "native": 4}
# section → (what it is called, who or where, when)
_FIELDS: dict[str, tuple[tuple[str, ...], tuple[str, ...], tuple[str, ...]]] = {
    "experience": (("position", "title"), ("company", "location"), ("start_date", "end_date")),
    "projects": (("name",), ("role",), ("start_date", "end_date")),
    "education": (("degree", "field_of_study"), ("institution", "grade"), ("start_date", "end_date")),
    "certificates": (("name",), ("issuer",), ("issue_date",)),
    "courses": (("name",), ("institution",), ("date",)),
    "awards": (("title",), ("issuer",), ("date",)),
    "publications": (("title",), ("publisher",), ("date",)),
    "volunteering": (("role",), ("organization",), ("start_date", "end_date")),
    "references": (("name",), ("position", "company"), ()),
    "custom": (("title",), ("subtitle",), ("start_date", "end_date", "date")),
}
_OPEN_ENDED = ("experience", "volunteering")
_FAMILIES = {
    "vazirmatn": (("CV Vazirmatn Latin", "Vazirmatn-Latin.woff2"), ("CV Vazirmatn", "Vazirmatn-Arabic.woff2")),
    "sora": (("CV Sora", "Sora-Latin.woff2"), ("CV Vazirmatn", "Vazirmatn-Arabic.woff2")),
}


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


def english_month(value: str) -> str:
    """ "2022-06" → "Jun 2022"."""
    found = _DATE.fullmatch(value.strip())
    if not found or not found[2] or not 1 <= int(found[2]) <= 12 or int(found[1]) < 1600:
        return value.strip()
    return f"{MONTHS_EN[int(found[2]) - 1]} {found[1]}"


def said(value: Any, language: str) -> str:
    """``value`` in ``language``, else in the other one."""
    if isinstance(value, dict):
        return str(value.get(language) or value.get("en") or value.get("fa") or "").strip()
    return "" if value is None else str(value).strip()


def web_address(value: Any) -> str:
    """The address when it is a web address, else nothing: no other scheme reaches a file or a page."""
    url = str(value or "").strip()
    return url if re.match(r"https?://[^\s/]", url, re.I) else ""


def _short(url: str) -> str:
    return re.sub(r"^https?://(www\.)?", "", url, flags=re.I).rstrip("/")


@functools.cache
def _font(file: str) -> str:
    return "data:font/woff2;base64," + base64.b64encode((HERE / "fonts" / file).read_bytes()).decode()


def qr_image(url: str) -> str:
    return str(segno.make(url, error="m").svg_data_uri(border=0, scale=4))


def _size(section: dict[str, Any]) -> dict[str, bool]:
    """``slim``: a line or two under its heading, set closer. ``whole``: short enough to stay on one page."""
    items = section["items"]
    if section["kind"] != "entries":
        return {"slim": section["kind"] == "words", "whole": True}
    rows = sum(1 + (not e["brief"]) + len(e["points"]) + bool(e["text"]) + bool(e["url"]) for e in items)
    return {"slim": len(items) <= 2 and all(e["brief"] for e in items), "whole": rows <= (12 if len(items) == 1 else 8)}


def prepare(
    content: dict[str, Any], language: str = "fa", *, design: Design | None = None, photo: str | None = None
) -> dict[str, Any]:
    """What a design prints: plain texts in one language, in the order the person chose."""
    language = "en" if language == "en" else "fa"
    d = design or Design.lenient(content.get("design"))
    content = without_hidden_lines(content)
    basics = content.get("basics") or {}
    contacts = basics.get("contacts") or {}
    month = persian_month if language == "fa" else english_month

    def when(section: str, item: dict[str, Any], keys: tuple[str, ...]) -> str:
        found = {key: month(str(item.get(key) or "")) for key in keys}
        if "start_date" not in found:
            return next((v for v in found.values() if v), "")
        end = found["end_date"]
        if not end and found["start_date"] and (section in _OPEN_ENDED or item.get("current")):
            end = "اکنون" if language == "fa" else "Present"
        return " – ".join(p for p in (found["start_date"], end) if p) or found.get("date", "")

    def entry(section: str, item: dict[str, Any]) -> dict[str, Any]:
        names, places, dates = _FIELDS[section]
        if section == "experience" and item.get("position"):
            names = ("position",)
        points = [said(h.get("text") if isinstance(h, dict) else h, language) for h in item.get("highlights") or []]
        comma = "، " if language == "fa" else ", "
        text = said(item.get("description") or item.get("summary"), language)
        if section == "references":
            text = "\n".join(t for t in (text, *(str(item.get(k) or "") for k in ("email", "phone"))) if t)
        url = web_address(item.get("url") or item.get("link"))
        points = [p for p in points if p]
        return {
            "brief": not (text or points or url),
            "title": comma.join(t for t in (said(item.get(k), language) for k in names) if t),
            "org": comma.join(t for t in (said(item.get(k), language) for k in places) if t),
            "dates": when(section, item, dates),
            "text": text,
            "points": points,
            "url": url,
            "address": _short(url),
        }

    def word(section: str, item: Any) -> dict[str, Any]:
        if not isinstance(item, dict):
            return {"name": said(item, language), "level": "", "grade": 0}
        name = item.get("language") or item.get("name") if section == "languages" else item.get("name")
        level = str(item.get("level") or "")
        grade = GRADES.get(level, 0)
        # a level nobody chose is not printed: older résumés carry "intermediate" for every skill
        level = LEVELS[language].get(level, level) if section == "languages" or item.get("show_level") else ""
        return {"name": said(name, language), "level": level, "grade": grade if level else 0}

    found: dict[str, dict[str, Any]] = {}
    if summary := said(basics.get("summary"), language):
        found["summary"] = {"kind": "text", "text": summary, "items": []}
    for name in SECTIONS[1:]:
        rows = content.get(name) or []
        if name in ("skills", "languages"):
            items = [w for w in (word(name, r) for r in rows) if w["name"]]
        else:
            items = [e for e in (entry(name, r) for r in rows if isinstance(r, dict)) if e["title"] or e["org"] or not e["brief"]]
        if items:
            found[name] = {"kind": "words" if name in ("skills", "languages") else "entries", "items": items}
    custom_titles = {}
    for part in content.get("custom") or []:
        items = [e for e in (entry("custom", r) for r in part.get("items") or [] if isinstance(r, dict)) if e["title"] or not e["brief"]]
        if items:
            found[f"custom:{part.get('id')}"] = {"kind": "entries", "items": items}
            custom_titles[f"custom:{part.get('id')}"] = said(part.get("title"), language)

    def titled(name: str) -> str:
        own = d.titles.get(name)
        return (getattr(own, language) if own else "") or custom_titles.get(name) or TITLES[language].get(name, "")

    location = contacts.get("location")
    email, phone = str(contacts.get("email") or "").strip(), str(contacts.get("phone") or "").strip()
    city = said(location.get("city"), language) if isinstance(location, dict) else said(location, language)
    links = [
        {"label": said(link.get("label"), language), "url": web_address(link.get("url"))}
        for link in contacts.get("links") or []
        if isinstance(link, dict)
    ]
    links = [link for link in links if link["url"]]
    reach = [
        {"kind": "email", "text": email, "href": f"mailto:{email}" if "@" in email else ""},
        {"kind": "phone", "text": phone, "href": "tel:" + re.sub(r"[^\d+]", "", phone) if phone.isascii() else ""},
        {"kind": "city", "text": city, "href": ""},
        *({"kind": "url", "text": _short(link["url"]), "href": link["url"]} for link in links),
    ]
    return {
        "language": language,
        "d": d,
        "basics": {
            "full_name": said(basics.get("full_name"), language),
            "headline": said(basics.get("headline"), language),
            "contacts": [c for c in reach if c["text"]],
            "links": links,
            "photo": photo if d.photo else None,
            "qr": {"url": links[0]["url"], "image": qr_image(links[0]["url"])} if d.qr and links else None,
        },
        "sections": [
            {"name": name, "title": titled(name), **found[name], **_size(found[name])} for name in d.arranged(list(found))
        ],
        "comma": "، " if language == "fa" else ", ",
    }


def sections(content: dict[str, Any], language: str) -> list[dict[str, Any]]:
    """Every section with something in it, in printed order, also those the person hid."""
    d = Design.lenient(content.get("design"))
    page = prepare(content, language, design=d.model_copy(update={"hidden": []}))
    return [{"name": s["name"], "title": s["title"], "hidden": s["name"] in d.hidden} for s in page["sections"]]


_env = jinja2.Environment(
    loader=jinja2.FileSystemLoader([HERE / "templates", HERE / "templates" / "designs"]), autoescape=True
)


def _breakable(address: str) -> Any:
    """An address that is too long for its line goes on after a slash or an @, not inside a word."""
    parts = re.findall(r"[^/@]*[/@]|[^/@]+$", address)
    # each part is escaped; one that no line can hold may break anywhere
    return Markup("<wbr>").join(
        Markup('<span class="nb">{}</span>').format(part) if len(part) <= 28 else escape(part) for part in parts
    )


_env.filters["breakable"] = _breakable


def html(
    content: dict[str, Any], language: str = "fa", *, design: Design | None = None, photo: str | None = None
) -> str:
    """The whole document, with its fonts and pictures inside: it loads nothing from anywhere."""
    page = prepare(content, language, design=design, photo=photo)
    d: Design = page["d"]
    rtl = page["language"] == "fa"
    fonts = _FAMILIES[d.font]
    scale, air = d.text_size / 100, d.spacing / 100
    return _env.get_template(f"{d.template}.html").render(
        **page,
        rtl=rtl,
        dir="rtl" if rtl else "ltr",
        start="right" if rtl else "left",
        end="left" if rtl else "right",
        faces=[{"family": family, "data": _font(file)} for family, file in fonts],
        family=Markup(", ".join(f"'{family}'" for family, _ in fonts) + ", sans-serif"),  # noqa: S704 - constants above
        accent=d.accent,
        accent_text=looks.readable(d.accent),
        ink=looks.ink_on(d.accent),
        tint=looks.tint,
        icon=(lambda name, color: icon(name.partition(":")[0], color)) if d.icons else (lambda name, color: ""),
        page_width=210 if d.paper == "A4" else 215.9,
        leading=round((1.72 if rtl else 1.52) * (0.65 + 0.35 * air), 3),
        pt=lambda size: f"{size * scale:.2f}pt",
        s=lambda size: f"{size * air * scale:.2f}pt",
        number=lambda n: str(n).translate(_PERSIAN) if rtl else str(n),
    )


def letter(content: dict[str, Any], body: str, title: str) -> dict[str, Any]:
    """Résumé content that prints a cover letter under the same head and in the same design."""
    basics = {k: v for k, v in (content.get("basics") or {}).items() if k != "summary"}
    look = {k: v for k, v in (content.get("design") or {}).items() if k not in ("order", "hidden", "titles", "qr", "photo")}
    return {"basics": basics, "design": look, "custom": [{"id": "letter", "title": title, "items": [{"description": body}]}]}


def _head(item: dict[str, Any], comma: str) -> str:
    return comma.join(v for v in (item["title"], item["org"]) if v)


def text(content: dict[str, Any], language: str = "fa") -> str:
    """The same résumé as plain text, for forms that only take text."""
    page = prepare(content, language)
    basics, comma = page["basics"], page["comma"]
    blocks = [[basics["full_name"], basics["headline"], " | ".join(c["text"] for c in basics["contacts"])]]
    for section in page["sections"]:
        lines = [section["title"]]
        if section["kind"] == "text":
            lines.append(section["text"])
        elif section["kind"] == "words":
            lines.append(comma.join(_word(item) for item in section["items"]))
        for index, item in enumerate(section["items"] if section["kind"] == "entries" else []):
            if index:
                blocks.append(lines)
                lines = []
            head = _head(item, comma)
            lines += [f"{head} ({item['dates']})" if item["dates"] else head, item["text"]]
            lines += [*(f"- {point}" for point in item["points"]), item["url"]]
        blocks.append(lines)
    return "\n\n".join("\n".join(line for line in block if line) for block in blocks) + "\n"


def _word(item: dict[str, str]) -> str:
    return f"{item['name']} ({item['level']})" if item["level"] else item["name"]


def _md(value: str) -> str:
    return re.sub(r"([\\`*_\[\]<>#|])", r"\\\1", value)


def markdown(content: dict[str, Any], language: str = "fa") -> str:
    page = prepare(content, language)
    basics, comma = page["basics"], page["comma"]
    reach = [f"[{_md(c['text'])}]({c['href']})" if c["href"] else _md(c["text"]) for c in basics["contacts"]]
    out = [f"# {_md(basics['full_name'])}", _md(basics["headline"]), " · ".join(reach)]
    for section in page["sections"]:
        out.append(f"## {_md(section['title'])}")
        if section["kind"] == "text":
            out.append(_md(section["text"]))
        elif section["kind"] == "words":
            out.append(_md(comma.join(_word(item) for item in section["items"])))
        else:
            for item in section["items"]:
                out += [f"### {_md(_head(item, comma))}", f"*{_md(item['dates'])}*" if item["dates"] else ""]
                out += [_md(item["text"]), "\n".join(f"- {_md(point)}" for point in item["points"])]
                out.append(f"<{item['url']}>" if item["url"] else "")
    return "\n\n".join(line for line in out if line) + "\n"
