"""Résumés in the formats other tools use: JSON Resume in and out, Vitrin's own file, and LaTeX source."""

import json
import re
from typing import Any
from urllib.parse import quote

from py_common.errors import ValidationException

from vitrin_api.render.design import Design, without_hidden
from vitrin_api.render.document import prepare, said, web_address
from vitrin_api.render.latex_renderer import latex_escape

JSON_RESUME = "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json"
MAX_ROWS = 100
_LEVELS = ("beginner", "intermediate", "advanced", "expert")
_FLUENCY = {
    "native": ("native", "mother", "زبان مادری", "بومی"),
    "fluent": ("fluent", "full professional", "bilingual", "روان", "c1", "c2"),
    "advanced": ("advanced", "professional", "پیشرفته", "b2"),
    "intermediate": ("intermediate", "conversational", "limited", "متوسط", "b1"),
    "beginner": ("beginner", "elementary", "basic", "مقدماتی", "a1", "a2"),
}


def both(value: Any) -> dict[str, str]:
    """A text filed under the language it is written in."""
    text = str(value or "").strip()
    return {"fa" if re.search(r"[\u0600-\u06ff]", text) else "en": text} if text else {}


def fluency(value: Any) -> str:
    said_ = str(value or "").lower()
    return next((level for level, words in _FLUENCY.items() if any(w in said_ for w in words)), "")


def vitrin_file(content: dict[str, Any], title: str) -> str:
    """Everything, in both languages, to keep or to take to another account. The photo is not in it."""
    basics = {k: v for k, v in (content.get("basics") or {}).items() if k != "photo"}
    body = {"format": "vitrin.resume", "title": title, "content": {**content, "basics": basics}}
    return json.dumps(body, ensure_ascii=False, indent=2)


def json_resume(content: dict[str, Any], language: str) -> str:
    content = without_hidden(content)
    basics = content.get("basics") or {}
    contacts = basics.get("contacts") or {}
    location = contacts.get("location")
    links = [link for link in contacts.get("links") or [] if isinstance(link, dict) and web_address(link.get("url"))]

    def say(value: Any) -> str:
        return said(value, language)

    def rows(name: str, make: Any) -> list[dict[str, Any]]:
        found = [make(item) for item in content.get(name) or [] if isinstance(item, dict)]
        return [clean for row in found if (clean := {k: v for k, v in row.items() if v})]

    def lines(item: dict[str, Any]) -> list[str]:
        points = (say(h.get("text") if isinstance(h, dict) else h) for h in item.get("highlights") or [])
        return [p for p in points if p]

    def span(item: dict[str, Any]) -> dict[str, str]:
        return {"startDate": str(item.get("start_date") or ""), "endDate": str(item.get("end_date") or "")}

    def words(name: str, key: str, level: str) -> list[dict[str, str]]:
        found = []
        for item in content.get(name) or []:
            row = item if isinstance(item, dict) else {"name": item}
            if label := say(row.get(key) or row.get("name")):
                shown = str(row.get("level") or "") if name == "languages" or row.get("show_level") else ""
                found.append({key: label, **({level: shown} if shown else {})})
        return found

    made: dict[str, Any] = {
        "$schema": JSON_RESUME,
        "basics": {
            "name": say(basics.get("full_name")),
            "label": say(basics.get("headline")),
            "email": str(contacts.get("email") or ""),
            "phone": str(contacts.get("phone") or ""),
            "url": links[0]["url"] if links else "",
            "summary": say(basics.get("summary")),
            "location": {"city": say(location.get("city")) if isinstance(location, dict) else say(location)},
            "profiles": [{"network": say(link.get("label")), "url": link["url"]} for link in links[1:]],
        },
        "work": rows("experience", lambda i: {
            "name": say(i.get("company")), "position": say(i.get("position") or i.get("title")),
            "location": say(i.get("location")), **span(i), "highlights": lines(i),
        }),
        "volunteer": rows("volunteering", lambda i: {
            "organization": say(i.get("organization")), "position": say(i.get("role")), **span(i),
            "summary": say(i.get("description")), "highlights": lines(i),
        }),
        "education": rows("education", lambda i: {
            "institution": say(i.get("institution")), "area": say(i.get("field_of_study")),
            "studyType": say(i.get("degree")), **span(i), "score": say(i.get("grade")),
        }),
        "awards": rows("awards", lambda i: {
            "title": say(i.get("title")), "date": str(i.get("date") or ""), "awarder": say(i.get("issuer")),
            "summary": say(i.get("description")),
        }),
        "certificates": rows("certificates", lambda i: {
            "name": say(i.get("name")), "date": str(i.get("issue_date") or ""), "issuer": say(i.get("issuer")),
            "url": web_address(i.get("url")),
        }),
        "publications": rows("publications", lambda i: {
            "name": say(i.get("title")), "publisher": say(i.get("publisher")), "releaseDate": str(i.get("date") or ""),
            "url": web_address(i.get("url")), "summary": say(i.get("description")),
        }),
        "skills": words("skills", "name", "level"),
        "languages": words("languages", "language", "fluency"),
        "references": rows("references", lambda i: {
            "name": ", ".join(t for t in (say(i.get(k)) for k in ("name", "position", "company")) if t),
            "reference": say(i.get("description")),
        }),
        "projects": rows("projects", lambda i: {
            "name": say(i.get("name")), "description": say(i.get("description")), "highlights": lines(i),
            "url": web_address(i.get("url")), **span(i),
        }),
    }
    made["basics"] = {k: v for k, v in made["basics"].items() if v and v != {"city": ""}}
    return json.dumps({k: v for k, v in made.items() if v}, ensure_ascii=False, indent=2)


def read(data: bytes) -> tuple[str, str, dict[str, Any], list[str]]:
    """``(format, title, content, what was left out)`` of a JSON Resume or a Vitrin file. Nothing is stored."""
    try:
        given = json.loads(data.decode("utf-8-sig"))
    except (ValueError, RecursionError) as exc:
        raise ValidationException("The file is not a readable JSON file") from exc
    if isinstance(given, dict) and given.get("format") == "vitrin.resume" and isinstance(given.get("content"), dict):
        content = given["content"]
        if isinstance(content.get("basics"), dict):  # a picture of another account means nothing here
            content["basics"].pop("photo", None)
        return "vitrin", str(given.get("title") or "")[:200], content, []
    known = {"basics", "work", "volunteer", "education", "awards", "certificates", "publications", "skills",
             "languages", "references", "projects"}
    if not isinstance(given, dict) or not known & given.keys():
        raise ValidationException("This is neither a JSON Resume nor a Vitrin file")
    basics = given.get("basics")
    basics = basics if isinstance(basics, dict) else {}

    def rows(name: str) -> list[dict[str, Any]]:
        found = given.get(name)
        return [r for r in found if isinstance(r, dict)][:MAX_ROWS] if isinstance(found, list) else []

    def text(value: Any) -> str:
        return value.strip()[:5000] if isinstance(value, str) else ""

    def span(row: dict[str, Any]) -> dict[str, str]:
        return {"start_date": text(row.get("startDate"))[:10], "end_date": text(row.get("endDate"))[:10]}

    def points(row: dict[str, Any], *more: str) -> list[dict[str, Any]]:
        lines = row.get("highlights")
        found = [*(text(row.get(k)) for k in more), *(map(text, lines[:50]) if isinstance(lines, list) else ())]
        return [{"text": both(line)} for line in found if line]

    profiles = basics.get("profiles")
    links = [{"label": "", "url": web_address(basics.get("url"))}]
    links += [
        {"label": text(p.get("network")), "url": web_address(p.get("url"))}
        for p in (profiles if isinstance(profiles, list) else [])[:10]
        if isinstance(p, dict)
    ]
    location = basics.get("location")
    city = text(location.get("city")) if isinstance(location, dict) else ""
    skills = []
    for row in rows("skills"):
        level = text(row.get("level")).lower()
        extra = {"level": level, "show_level": True} if level in _LEVELS else {}
        skills.append({"name": both(text(row.get("name"))), **extra})
        words = row.get("keywords")
        skills += [{"name": both(text(w))} for w in (words if isinstance(words, list) else [])[:30] if text(w)]
    content = {
        "schema_version": "resume.v1",
        "basics": {
            "full_name": both(text(basics.get("name"))),
            "headline": both(text(basics.get("label"))),
            "summary": both(text(basics.get("summary"))),
            "contacts": {
                "email": text(basics.get("email")),
                "phone": text(basics.get("phone")),
                "location": {"city": both(city)},
                "links": [link for link in links if link["url"]],
            },
        },
        "experience": [
            {"position": both(text(r.get("position"))), "company": both(text(r.get("name") or r.get("company"))),
             "location": both(text(r.get("location"))), **span(r), "highlights": points(r, "summary")}
            for r in rows("work")
        ],
        "volunteering": [
            {"role": both(text(r.get("position"))), "organization": both(text(r.get("organization"))), **span(r),
             "description": both(text(r.get("summary"))), "highlights": points(r)}
            for r in rows("volunteer")
        ],
        "education": [
            {"degree": both(text(r.get("studyType"))), "field_of_study": both(text(r.get("area"))),
             "institution": both(text(r.get("institution"))), "grade": text(r.get("score")), **span(r)}
            for r in rows("education")
        ],
        "awards": [
            {"title": both(text(r.get("title"))), "issuer": both(text(r.get("awarder"))),
             "date": text(r.get("date"))[:10], "description": both(text(r.get("summary")))}
            for r in rows("awards")
        ],
        "certificates": [
            {"name": both(text(r.get("name"))), "issuer": both(text(r.get("issuer"))),
             "issue_date": text(r.get("date"))[:10], "url": web_address(r.get("url"))}
            for r in rows("certificates")
        ],
        "publications": [
            {"title": both(text(r.get("name"))), "publisher": both(text(r.get("publisher"))),
             "date": text(r.get("releaseDate"))[:10], "url": web_address(r.get("url")),
             "description": both(text(r.get("summary")))}
            for r in rows("publications")
        ],
        "projects": [
            {"name": both(text(r.get("name"))), "description": both(text(r.get("description"))),
             "url": web_address(r.get("url")), **span(r), "highlights": points(r)}
            for r in rows("projects")
        ],
        "skills": [s for s in skills if s["name"]],
        "languages": [
            {"language": both(text(r.get("language"))), "level": fluency(r.get("fluency"))} for r in rows("languages")
        ],
        "references": [
            {"name": both(text(r.get("name"))), "description": both(text(r.get("reference")))}
            for r in rows("references")
        ],
    }
    left = sorted(str(k)[:40] for k in given.keys() - known - {"$schema", "meta"} if given[k])[:20]
    return "json_resume", text(basics.get("name"))[:200], content, left


def _href_target(address: str) -> str:
    """Keep query separators and fragments, but never put raw TeX commands into href."""
    uri = quote(address, safe=":/?#[]@!$&'()*+,;=%")
    return re.sub(r"[%#&$]", lambda match: "\\" + match.group(), uri)


def latex(content: dict[str, Any], language: str, design: Design) -> str:
    """Source for XeLaTeX, which sets Persian. It needs the fonts named in its head."""
    page = prepare(content, language, design=design)
    rtl, comma, basics = page["language"] == "fa", page["comma"], page["basics"]

    def tex(value: str, *, latin: bool = False) -> str:
        escaped = latex_escape(" ".join(value.split()))
        # A field may fall back to its English version on a Persian page.
        english = re.search(r"[A-Za-z]", value) and not re.search(r"[\u0600-\u06ff]", value)
        return rf"\lr{{{escaped}}}" if rtl and (latin or english) else escaped

    reach = []
    for contact in basics["contacts"]:
        shown = tex(contact["text"], latin=contact["kind"] != "city")
        href = contact["href"]
        reach.append(rf"\href{{{_href_target(href)}}}{{{shown}}}" if href else shown)
    paper = "a4paper" if design.paper == "A4" else "letterpaper"
    out = [
        "% Compile with: xelatex -no-shell-escape resume.tex",
        rf"\documentclass[10pt,{paper}]{{article}}",
        rf"\usepackage[margin={design.margin}mm]{{geometry}}",
        r"\usepackage{xcolor}",
        r"\usepackage{enumitem}",
        r"\usepackage[hidelinks]{hyperref}",
        *(
            [r"\usepackage{xepersian}", r"\settextfont{Vazirmatn}", r"\setlatintextfont{Vazirmatn}"]
            if rtl
            else [r"\usepackage{fontspec}", r"% \setmainfont{Sora}"]
        ),
        rf"\definecolor{{accent}}{{HTML}}{{{design.accent[1:].upper()}}}",
        r"\setlength{\parindent}{0pt}",
        r"\setlist[itemize]{leftmargin=1.4em,itemsep=1pt,topsep=2pt}",
        r"\newcommand{\cvsection}[1]{\par\medskip{\large\bfseries\color{accent}#1}\par"
        r"\vspace{-6pt}{\color{accent}\rule{\linewidth}{0.5pt}}\par}",
        r"\newcommand{\cventry}[3]{\par\smallskip\textbf{#1}#2\hfill{\small #3}\par}",
        r"\pagestyle{empty}",
        r"\begin{document}",
        rf"{{\LARGE\bfseries {tex(basics['full_name'])}}}\par",
    ]
    if basics["headline"]:
        out.append(rf"{{\large\color{{accent}} {tex(basics['headline'])}}}\par")
    if reach:
        out.append(r" \quad ".join(reach) + r"\par")
    for section in page["sections"]:
        out.append(rf"\cvsection{{{tex(section['title'])}}}")
        if section["kind"] == "text":
            out.append(tex(section["text"]) + r"\par")
        elif section["kind"] == "words":
            words = (f"{w['name']} ({w['level']})" if w["level"] else w["name"] for w in section["items"])
            out.append(comma.join(tex(word) for word in words) + r"\par")
        for item in section["items"] if section["kind"] == "entries" else []:
            org = tex(comma) + " " + tex(item["org"]) if item["org"] and item["title"] else ""
            out.append(rf"\cventry{{{tex(item['title'] or item['org'])}}}{{{org}}}{{{tex(item['dates'])}}}")
            if item["text"]:
                out.append(tex(item["text"]) + r"\par")
            if item["points"]:
                out += [r"\begin{itemize}", *(rf"  \item {tex(p)}" for p in item["points"]), r"\end{itemize}"]
            if item["url"]:
                out.append(rf"\href{{{_href_target(item['url'])}}}{{{tex(item['address'], latin=True)}}}\par")
    return "\n".join([*out, r"\end{document}", ""])
