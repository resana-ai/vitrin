"""What a job asks for, taken from its own text."""

from __future__ import annotations

import re
from typing import Any

from vitrin_ai.lexicon import DIGITS, find_terms, fold, mentions
from vitrin_ai.llm import ChatModel, ask

SYSTEM = (
    "You list the requirements of a job. Copy each requirement's name from the text as it is written there, at most "
    'five words. Answer {"requirements": [{"name": "…", "category": "skill|experience|qualification", '
    '"importance": "required|preferred"}]}.'
)
_YEARS = re.compile(
    r"\d+\s?\+?\s*(?:years?(?:\s+of)?(?:\s+\w+)?\s+experience|years?|سال(?:\s+سابقه(?:\s+کار)?)?)", re.IGNORECASE
)


class JobMatcher:
    """Finds required skills, experience and qualifications in a job text."""

    def extract_requirements(self, job_text: str, own_skills: list[str] | None = None) -> list[dict[str, Any]]:
        """Without AI: known tools and qualifications, years of experience, and any of the person's own
        skills the text names. Everything returned is in the text; what it does not know, it misses."""
        found = find_terms(job_text)
        for skill in own_skills or []:
            if skill and skill not in found and not find_terms(skill) and mentions(job_text, skill):
                found[skill] = "skill"
        rows = [(name, category) for name, category in found.items()]
        if years := _YEARS.search(job_text.translate(DIGITS)):
            rows.append((re.sub(r"\s+", " ", years.group(0)).strip(), "experience"))
        return [
            {"id": f"req_{i}", "name": name, "category": category, "importance": "required"}
            for i, (name, category) in enumerate(rows, 1)
        ]

    async def extract(
        self, job_text: str, model: ChatModel, own_skills: list[str] | None = None
    ) -> list[dict[str, Any]]:
        """With AI, keeping only names that really occur in the text."""
        answer = await ask(model, "requirements", SYSTEM, {"job_text": job_text})
        rows = self.extract_requirements(job_text, own_skills)
        seen, text = {fold(r["name"]) for r in rows}, fold(job_text)
        listed = answer.get("requirements")
        for item in listed if isinstance(listed, list) else []:
            if not isinstance(item, dict):
                continue
            name = str(item.get("name") or "").strip()[:80]
            known = [r for r in rows if fold(r["name"]) in find_terms_folded(name) or fold(r["name"]) == fold(name)]
            for row in known:
                row["importance"] = "preferred" if item.get("importance") == "preferred" else row["importance"]
            if known or not name or fold(name) in seen or fold(name) not in text:
                continue
            seen.add(fold(name))
            category = item.get("category")
            rows.append(
                {
                    "id": f"req_{len(rows) + 1}",
                    "name": name,
                    "category": category if category in ("skill", "experience", "qualification") else "skill",
                    "importance": "preferred" if item.get("importance") == "preferred" else "required",
                }
            )
        return rows[:40]


def find_terms_folded(name: str) -> set[str]:
    return {fold(term) for term in find_terms(name)}
