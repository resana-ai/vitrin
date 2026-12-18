"""Facts from the text of an old résumé, each with the words it came from."""

from typing import Any

from vitrin_ai.lexicon import find_terms
from vitrin_ai.llm import ChatModel
from vitrin_ai.pipeline.resume_builder import ResumeBuilderPipeline

_KINDS = {"experience": "employment", "education": "education", "projects": "project", "certificates": "certificate"}


class CVParser:
    """Every fact is a proposal (``pending``) until the person confirms it."""

    @staticmethod
    def known_terms(text: str) -> list[dict[str, Any]]:
        """Tools and languages the text names. Needs no AI, and finds only names it knows."""
        return [
            {"type": "skill", "payload": {"name": name}}
            for name, category in find_terms(text).items()
            if category == "skill"
        ]

    @staticmethod
    def from_fields(fields: dict[str, Any]) -> list[dict[str, Any]]:
        """Core's parsed fields: ``{skills: {value, confidence, source}, …}``."""
        facts = []
        for field, kind in (("skills", "skill"), ("languages", "language"), ("education", "education")):
            found = fields.get(field)
            if not isinstance(found, dict) or not isinstance(found.get("value"), list):
                continue
            for value in found["value"]:
                if isinstance(value, dict):
                    payload = {k: str(v) for k, v in value.items() if v}
                else:
                    payload = {"institution" if kind == "education" else "name": str(value)} if value else {}
                if payload:
                    facts.append({"type": kind, "payload": payload, "confidence": found.get("confidence")})
        return facts

    @staticmethod
    async def with_ai(text: str, model: ChatModel, language: str) -> list[dict[str, Any]]:
        """Jobs, studies, projects and certificates, copied from the text word for word."""
        data, _ = await ResumeBuilderPipeline().extract(text, model, language)
        facts: list[dict[str, Any]] = []
        for section, kind in _KINDS.items():
            for item in data[section]:
                payload = {("title" if k == "position" else k): v for k, v in item.items()}
                facts.append({"type": kind, "payload": payload})
        facts += [{"type": "skill", "payload": {"name": name}} for name in data["skills"]]
        facts += [{"type": "language", "payload": {"name": name}} for name in data["languages"]]
        return facts
