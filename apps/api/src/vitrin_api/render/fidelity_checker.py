"""Round-trip re-parse fidelity scorer evaluating exported document machine readability."""

import re
import unicodedata
from typing import Any


def _plain(text: str) -> str:
    """As a search compares it: a PDF keeps no half-space, and some fonts store Arabic presentation forms."""
    return unicodedata.normalize("NFKC", text).replace("\u200c", "").lower()


def _turned(token: str) -> str:
    """The PDF reader gives a number in Persian digits back to front, though it stands correctly in the file."""
    return token[::-1] if re.fullmatch(r"[۰-۹]+", token) else token


class FidelityScorer:
    """Calculates fidelity score (0.0 to 1.0) between structured resume and extracted text."""

    def _resolve_lang(self, val: Any, lang: str) -> str:
        if isinstance(val, dict):
            return str(val.get(lang) or val.get("en") or val.get("fa") or "")
        return str(val) if val is not None else ""

    def extract_critical_tokens(self, resume: dict[str, Any], language: str = "en") -> set[str]:
        tokens: set[str] = set()

        basics = resume.get("basics") or {}
        contacts = basics.get("contacts") or {}

        full_name = self._resolve_lang(basics.get("full_name"), language)
        if full_name:
            tokens.update(full_name.lower().split())

        if contacts.get("email"):
            tokens.add(str(contacts["email"]).lower())
        if contacts.get("phone"):
            tokens.add(str(contacts["phone"]).lower())

        for exp in resume.get("experience") or []:
            comp = self._resolve_lang(exp.get("company"), language)
            pos = self._resolve_lang(exp.get("position"), language)
            if comp:
                tokens.update(comp.lower().split())
            if pos:
                tokens.update(pos.lower().split())

            for h in exp.get("highlights") or []:
                text = ""
                if isinstance(h, dict):
                    text = self._resolve_lang(h.get("text"), language)
                else:
                    text = self._resolve_lang(h, language)
                # Extract metrics or significant terms
                metrics = re.findall(r"\b\d+%?|\b[a-zA-Z]{4,}\b", text)
                tokens.update(m.lower() for m in metrics[:5])

        for s in resume.get("skills") or []:
            skill_name = self._resolve_lang(s.get("name") if isinstance(s, dict) else s, language)
            if skill_name:
                tokens.update(skill_name.lower().split())

        return {t for t in tokens if len(t) > 1}

    def compute_fidelity(self, source_resume: dict[str, Any], exported_text: str, language: str = "en") -> float:
        critical_tokens = self.extract_critical_tokens(source_resume, language=language)
        if not critical_tokens:
            return 1.0

        exported = _plain(exported_text)
        found = sum(1 for token in map(_plain, critical_tokens) if token in exported or _turned(token) in exported)

        score = found / len(critical_tokens)
        return round(score, 4)
