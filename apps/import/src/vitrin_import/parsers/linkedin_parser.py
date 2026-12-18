"""LinkedIn data export ZIP parser extracting strictly professional records."""

import csv
import io
import re
import zipfile
from collections.abc import Callable, Iterator
from typing import Any

MAX_MEMBER_BYTES = 5 * 1024 * 1024  # unpacked size of one CSV
MAX_ROWS = 500  # per file

type Row = dict[str, str]


_MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split()


def _date(value: str) -> str:
    """ "Mar 2021" → "2021-03"; anything else stays as LinkedIn wrote it."""
    found = re.fullmatch(r"(?:\d{1,2} )?([A-Za-z]{3})[a-z]* (\d{4})", value.strip())
    if not found or found[1].lower() not in _MONTHS:
        return value.strip()
    return f"{found[2]}-{_MONTHS.index(found[1].lower()) + 1:02d}"


def _dates(row: Row) -> dict[str, str]:
    return {
        "start_date": _date(row.get("Started On") or row.get("Start Date") or ""),
        "end_date": _date(row.get("Finished On") or row.get("End Date") or ""),
    }


def _basics(row: Row) -> dict[str, str]:
    name = " ".join(p for p in (row.get("First Name", ""), row.get("Last Name", "")) if p)
    sites = re.findall(r"https?://[^\s,\]]+", row.get("Websites", ""))
    return {
        "name": name,
        "headline": row.get("Headline", ""),
        "summary": row.get("Summary", ""),
        "city": row.get("Geo Location", "").split(",")[0],
        "url": sites[0] if sites else "",
    }


_READERS: dict[str, tuple[str, Callable[[Row], dict[str, str]]]] = {
    "Positions.csv": (
        "employment",
        lambda r: {
            "company": r.get("Company Name", ""),
            "title": r.get("Title", ""),
            "location": r.get("Location", ""),
            **_dates(r),
            "description": r.get("Description", ""),
        },
    ),
    "Education.csv": (
        "education",
        lambda r: {
            "institution": r.get("School Name", ""),
            "degree": r.get("Degree Name", ""),
            **_dates(r),
            "description": r.get("Notes", ""),
        },
    ),
    "Languages.csv": ("language", lambda r: {"name": r.get("Name", ""), "level": r.get("Proficiency", "")}),
    "Skills.csv": ("skill", lambda r: {"name": r.get("Name", "")}),
    "Certifications.csv": (
        "certificate",
        lambda r: {"name": r.get("Name", ""), "issuer": r.get("Authority", ""), "url": r.get("Url", ""), **_dates(r)},
    ),
    "Projects.csv": (
        "project",
        lambda r: {
            "name": r.get("Title", ""),
            "description": r.get("Description", ""),
            "url": r.get("Url", ""),
            **_dates(r),
        },
    ),
}
ALLOWED_PROFESSIONAL_FILES = frozenset({*_READERS, "Profile.csv", "Email Addresses.csv"})


class UnreadableArchive(ValueError):
    """Not a LinkedIn export, or one that unpacks to more than a person's career can fill."""


class LinkedInExportParser:
    """Parses user-downloaded LinkedIn ZIP archives under strict privacy guarantees."""

    @classmethod
    def parse_archive(cls, zip_bytes: bytes) -> dict[str, Any]:
        """Read only the career files; messages, contacts and everything else are never opened."""
        facts: list[dict[str, Any]] = []
        basics: dict[str, str] = {}
        try:
            with zipfile.ZipFile(io.BytesIO(zip_bytes)) as archive:
                for member in archive.infolist():
                    name = member.filename.rsplit("/", 1)[-1]
                    if name not in ALLOWED_PROFESSIONAL_FILES:
                        continue
                    with archive.open(member) as handle:
                        # the header's size can lie, so the read itself is bounded
                        raw = handle.read(MAX_MEMBER_BYTES + 1)
                    if len(raw) > MAX_MEMBER_BYTES:
                        raise UnreadableArchive(f"{member.filename} is too large")
                    if name in _READERS:
                        facts += cls._facts(raw, *_READERS[name])
                    elif name == "Profile.csv":
                        basics |= next((_basics(row) for row in cls._rows(raw)), {})
                    else:
                        found = [row for row in cls._rows(raw) if row.get("Confirmed", "Yes") == "Yes"]
                        found.sort(key=lambda row: row.get("Primary") != "Yes")
                        basics |= {"email": found[0].get("Email Address", "")} if found else {}
        except (zipfile.BadZipFile, RuntimeError, NotImplementedError, csv.Error) as exc:
            raise UnreadableArchive("The file is not a readable ZIP archive") from exc
        return {
            "source": "linkedin_export",
            "extracted_count": len(facts),
            "facts": facts,
            "basics": {k: v for k, v in basics.items() if v},
        }

    @staticmethod
    def _rows(raw: bytes) -> Iterator[Row]:
        lines = raw.decode("utf-8-sig", errors="replace").splitlines(keepends=True)
        # LinkedIn puts notes above some headers; the header is the first line with a column name we know
        known = ("Company Name", "School Name", "Name", "Title", "First Name", "Email Address")
        start = next((i for i, line in enumerate(lines) if any(k in line.split(",") for k in known)), 0)
        for row in csv.DictReader(io.StringIO("".join(lines[start:]))):
            yield {k.strip(): v.strip()[:5000] for k, v in row.items() if isinstance(k, str) and isinstance(v, str)}

    @classmethod
    def _facts(cls, raw: bytes, kind: str, read: Callable[[Row], dict[str, str]]) -> list[dict[str, Any]]:
        facts = []
        for row in cls._rows(raw):
            payload = {k: v for k, v in read(row).items() if v}
            if payload:
                facts.append(
                    {"type": kind, "payload": payload, "provenance": "linkedin_export", "status": "pending"}
                )
            if len(facts) >= MAX_ROWS:
                break
        return facts
