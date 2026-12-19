"""Persian and English résumé translation with a glossary. No model, no translation."""

from __future__ import annotations

import re
from typing import Any

from pydantic import BaseModel, Field
from vitrin_ai.fact_lock.validator import _quantities
from vitrin_ai.lexicon import find_terms, fold
from vitrin_ai.llm import ChatModel, FactLockFailed, ask

SYSTEM = (
    "You translate résumé text from `source_lang` to `target_lang`. Use every pair in `glossary` exactly. Keep numbers, "
    "dates and the names of tools and brands. Use the zero-width non-joiner in Persian where it belongs. Add nothing, "
    'leave nothing out. `avoid` lists what was wrong in an earlier try. Answer {"translated_text": "…"}.'
)


class TranslationResult(BaseModel):
    """A machine translation: the person reviews it before it counts."""

    translated_text: str
    applied_glossary_terms: list[str] = Field(default_factory=list)
    needs_review: bool = True


class BilingualTranslator:
    """Translates résumé content between Persian and English, holding it to the glossary and the numbers."""

    def __init__(self, default_glossary: list[dict[str, Any]] | None = None) -> None:
        self.glossary = default_glossary or []

    async def translate(
        self,
        text: str,
        source_lang: str,
        target_lang: str,
        model: ChatModel,
        user_glossary: list[dict[str, Any]] | None = None,
    ) -> TranslationResult:
        # the person's own terms win over the defaults
        terms = {fold(str(t.get(source_lang) or "")): t for t in [*self.glossary, *(user_glossary or [])]}
        needed = {
            str(t[source_lang]): str(t[target_lang])
            for key, t in terms.items()
            if key and t.get(target_lang) and re.search(rf"(?<!\w){re.escape(key)}(?!\w)", fold(text))
        }
        wrong: list[str] = []
        for _ in range(2):
            answer = await ask(
                model,
                "translate",
                SYSTEM,
                {
                    "text": text,
                    "source_lang": source_lang,
                    "target_lang": target_lang,
                    "glossary": needed,
                    "avoid": wrong,
                },
            )
            translated = str(answer.get("translated_text") or "").strip()
            wrong = self._problems(text, translated, needed)
            if translated and not wrong:
                return TranslationResult(
                    translated_text=translated, applied_glossary_terms=[f"{a} -> {b}" for a, b in needed.items()]
                )
        raise FactLockFailed(wrong or ["the translation is empty"])

    @staticmethod
    def _problems(text: str, translated: str, needed: dict[str, str]) -> list[str]:
        said, written = _quantities(text), _quantities(translated)
        problems = [shown for amount, shown in written.items() if amount not in said]
        problems += [f"missing: {shown}" for amount, shown in said.items() if amount not in written]
        extra = find_terms(translated).keys() - find_terms(text).keys()
        extra -= find_terms(" ".join(needed.values())).keys()
        problems += sorted(extra)
        problems += [f"glossary: {term}" for term in needed.values() if fold(term) not in fold(translated)]
        return problems
