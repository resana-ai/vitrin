"""Coverage of a job's requirements by confirmed facts, and a variant made of the person's own content."""

import copy
from typing import Any, ClassVar

from pydantic import BaseModel
from vitrin_ai.lexicon import find_terms, fold, mentions


class CoverageReport(BaseModel):
    have: list[str] = []
    maybe: list[str] = []
    missing: list[str] = []


def text_of(value: Any) -> str:
    """Every word of a piece of résumé content, in both languages."""
    if isinstance(value, dict):
        return " . ".join(filter(None, (text_of(v) for k, v in value.items() if k not in _NOT_WORDS)))
    if isinstance(value, list):
        return " . ".join(filter(None, (text_of(v) for v in value)))
    return str(value) if isinstance(value, str | int | float) and not isinstance(value, bool) else ""


_NOT_WORDS = {"id", "fact_refs", "translation_status", "schema_version", "standard_skill_id", "design", "photo"}


class TailorPipeline:
    """Matches requirements with facts and reorders content. It never writes a word."""

    # having the second makes the first plausible, so the person is asked; it is never counted as "have"
    RELATED_SKILLS_MAP: ClassVar[dict[str, list[str]]] = {
        "kubernetes": ["docker"],
        "postgresql": ["sql", "mysql"],
        "fastapi": ["python"],
        "django": ["python"],
        "react": ["typescript", "javascript"],
        "next.js": ["react"],
        "typescript": ["javascript"],
        "mysql": ["sql", "postgresql"],
    }

    def compute_coverage(
        self,
        requirements: list[dict[str, Any]],
        confirmed_facts: list[dict[str, Any]],
    ) -> dict[str, list[str]]:
        said = "\n".join(f"{f.get('value') or ''} . {f.get('context') or ''}" for f in confirmed_facts)
        own = {fold(term) for term in find_terms(said)}
        report: dict[str, set[str]] = {"have": set(), "maybe": set(), "missing": set()}
        for requirement in requirements:
            name = str(requirement.get("name") or "")
            if not name:
                continue
            if requirement.get("category") == "experience":
                report["maybe"].add(name)  # years are for the person to judge
            elif mentions(said, name):
                report["have"].add(name)
            elif own & set(self.RELATED_SKILLS_MAP.get(name.lower(), [])):
                report["maybe"].add(name)
            else:
                report["missing"].add(name)
        return {key: sorted(names) for key, names in report.items()}

    def order_highlights(
        self,
        highlights: list[dict[str, Any]],
        coverage: dict[str, list[str]],
    ) -> list[dict[str, Any]]:
        """Orders highlights so those demonstrating required matched skills appear first."""
        return sorted(highlights, key=lambda item: self._relevance(item, coverage), reverse=True)

    def _relevance(self, item: Any, coverage: dict[str, list[str]]) -> int:
        text = text_of(item)
        return sum(1 for name in coverage.get("have", []) if mentions(text, name))

    def tailor(
        self, content: dict[str, Any], coverage: dict[str, list[str]]
    ) -> tuple[dict[str, Any], list[dict[str, Any]]]:
        """A copy of ``content`` with skills, projects and highlights that answer the job first.

        Jobs and studies keep their order (it is their dates'). Returns the copy and what moved.
        """
        variant, changes = copy.deepcopy(content), list[dict[str, Any]]()
        for section in ("skills", "projects", "certificates"):
            items = variant.get(section)
            if isinstance(items, list):
                self._reorder(variant, section, f"/{section}", coverage, changes)
        for section in ("experience", "projects"):
            for index, item in enumerate(variant.get(section) or []):
                if isinstance(item, dict) and isinstance(item.get("highlights"), list):
                    self._reorder(item, "highlights", f"/{section}/{index}/highlights", coverage, changes)
        return variant, changes

    def _reorder(
        self, holder: dict[str, Any], key: str, path: str, coverage: dict[str, list[str]], changes: list[dict[str, Any]]
    ) -> None:
        items = holder[key]
        order = sorted(range(len(items)), key=lambda i: -self._relevance(items[i], coverage))
        if order != list(range(len(items))):
            holder[key] = [items[i] for i in order]
            changes.append({"path": path, "change": "reordered", "order": order})
