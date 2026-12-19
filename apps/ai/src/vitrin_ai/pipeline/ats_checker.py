"""Rule-based résumé analysis: what an applicant tracking system can read and what a reader would miss.

Nothing here scores a name, a university, an age, a gender or a gap between jobs.
"""

import re
from typing import Any

from vitrin_ai.lexicon import DIGITS

RUBRIC_VERSION = "ats-basic-2"
WEIGHTS = {"contact_completeness": 0.35, "date_formatting": 0.25, "headings_and_structure": 0.25, "bullet_impact": 0.15}
_DATE = re.compile(r"^\d{4}(?:-\d{1,2}(?:-\d{1,2})?)?$")
_NOW = {"present", "now", "current", "اکنون", "تاکنون", "حال"}
_SEVERITY = {"high": 0, "medium": 1, "low": 2}


def _text(value: Any) -> str:
    if isinstance(value, dict):
        return str(value.get("en") or value.get("fa") or "")
    return str(value or "")


class ATSChecker:
    """Evaluates a resume.v1 JSON structure against ATS & formatting rules."""

    def evaluate(self, resume: dict[str, Any]) -> dict[str, Any]:
        findings: list[dict[str, Any]] = []

        def found(code: str, severity: str, path: str, message: str) -> None:
            findings.append({"type": code, "severity": severity, "field": path, "message": message})

        experience = [e for e in resume.get("experience") or [] if isinstance(e, dict)]
        scores: dict[str, int | None] = {
            "contact_completeness": self._contacts(resume, found),
            "date_formatting": self._dates(resume, found),
            "headings_and_structure": self._structure(resume, experience, found),
            "bullet_impact": self._bullets(experience, found),
        }
        # a category with nothing to judge (no dates at all) does not move the score
        judged = {k: v for k, v in scores.items() if v is not None}
        total = sum(WEIGHTS[k] for k in judged)
        overall = round(sum(WEIGHTS[k] * v for k, v in judged.items()) / total) if total else 0
        findings.sort(key=lambda f: _SEVERITY[f["severity"]])
        return {
            "score": overall,
            "category_scores": scores,
            "findings": findings,
            "rubric_version": RUBRIC_VERSION,
        }

    @staticmethod
    def _contacts(resume: dict[str, Any], found: Any) -> int:
        basics = resume.get("basics") or {}
        contacts = basics.get("contacts") or {}
        has = {"email": bool(contacts.get("email")), "phone": bool(contacts.get("phone"))}
        if all(has.values()):
            return 100
        if any(has.values()):
            missing = next(name for name, there in has.items() if not there)
            found("missing_contact", "medium", "basics.contacts", f"Missing {missing} contact information.")
            return 60
        found("missing_contact", "high", "basics.contacts", "Missing both email and phone contact information.")
        return 20

    @staticmethod
    def _dates(resume: dict[str, Any], found: Any) -> int | None:
        total = valid = 0
        for section in ("experience", "education"):
            for index, item in enumerate(resume.get(section) or []):
                for key in ("start_date", "end_date"):
                    value = str(item.get(key) or "").strip() if isinstance(item, dict) else ""
                    if not value:
                        continue
                    total += 1
                    if _DATE.match(value.translate(DIGITS)) or value.lower() in _NOW:
                        valid += 1
                        continue
                    found(
                        "invalid_date_format",
                        "medium",
                        f"{section}.{index}.{key}",
                        f"'{value}' is not a date a parser reads. Write it as YYYY-MM or YYYY.",
                    )
        return round(100 * valid / total) if total else None

    @staticmethod
    def _structure(resume: dict[str, Any], experience: list[dict[str, Any]], found: Any) -> int:
        score = 100
        basics = resume.get("basics") or {}
        if not _text(basics.get("full_name")):
            score -= 30
            found("missing_name", "high", "basics.full_name", "The résumé has no name.")
        if not experience and not resume.get("projects"):
            score -= 30
            found("missing_experience", "high", "experience", "No work experience or projects are listed.")
        if not resume.get("skills"):
            score -= 20
            found("missing_skills", "medium", "skills", "No skills are listed.")
        return score

    @staticmethod
    def _bullets(experience: list[dict[str, Any]], found: Any) -> int | None:
        if not experience:
            return None
        bullets = [
            (f"experience.{i}.highlights.{j}", _text(h.get("text") if isinstance(h, dict) else h))
            for i, job in enumerate(experience)
            for j, h in enumerate(job.get("highlights") or [])
        ]
        bullets = [(path, text) for path, text in bullets if text.strip()]
        if not bullets:
            found("missing_highlights", "medium", "experience", "No job says what was achieved in it.")
            return 0
        score = 0
        for path, text in bullets:
            measured, readable = bool(re.search(r"\d", text.translate(DIGITS))), 3 <= len(text.split()) <= 40
            score += 50 * measured + 50 * readable
            if not measured:
                found("unquantified_achievement", "low", path, "No number shows the result of this work.")
            if not readable:
                found("bullet_length", "low", path, "Keep a highlight between 3 and 40 words.")
        return round(score / len(bullets))
