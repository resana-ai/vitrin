"""Fact-locked bullet rewriting. When a real number is missing the person is asked for it, not given one."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field
from vitrin_ai.fact_lock.validator import FactLockValidator, write_locked
from vitrin_ai.lexicon import find_terms, fold, mentions
from vitrin_ai.llm import ChatModel, ask

SYSTEM = (
    "You rewrite one résumé bullet: a strong, plain action verb, one sentence, the same language as the bullet. Use "
    "only what `bullet` and `facts` say. Never add a technology, number, result, employer, team size or rank that is "
    "not there, and never make a claim stronger than it was. `avoid` lists what an earlier try wrongly added. "
    'Answer {"rewritten_text": "…"}.'
)
_IMPROVED = ("improv", "optimi", "performance", "increas", "reduc", "بهبود", "بهینه", "افزایش", "کاهش")


class RewriteResult(BaseModel):
    """Result of a bullet rewrite."""

    rewritten_text: str
    fact_refs: list[str] = Field(default_factory=list)
    needs_user_clarification: bool = False
    clarification_question: str | None = None


def fact_refs(text: str, facts: list[dict[str, Any]]) -> list[str]:
    """The facts a text really names, not every fact there is."""
    terms = find_terms(text).keys()
    validator = FactLockValidator()
    amounts = validator.amounts(text)
    refs = []
    for fact in facts:
        value = str(fact.get("value", ""))
        source = f"{value} {fact.get('context', '')}"
        if fact.get("id") and value and (
            mentions(text, value)
            or (terms and find_terms(source).keys() & terms)
            or (amounts and validator.amounts(source) & amounts)
        ):
            refs.append(str(fact["id"]))
    return refs


class BulletRewriter:
    """Rewrites résumé bullets, strictly governed by confirmed facts."""

    def __init__(self) -> None:
        self.validator = FactLockValidator()

    def clarification(self, bullet_text: str, facts: list[dict[str, Any]]) -> str | None:
        """The question to ask when a bullet claims an improvement nobody has put a number on."""
        folded = fold(bullet_text)
        if not any(stem in folded for stem in _IMPROVED):
            return None
        if any(f.get("type") == "metric" for f in facts) or self.validator.extract_metrics(bullet_text):
            return None
        if any("\u0600" <= c <= "\u06ff" for c in bullet_text):
            return "این بهبود را با چه عددی می‌توانید نشان دهید؟ مثلاً درصد، زمان یا تعداد کاربر."
        return "What number shows this improvement? For example a percentage, a time or a count of users."

    async def rewrite(self, bullet_text: str, facts: list[dict[str, Any]], model: ChatModel) -> RewriteResult:
        if question := self.clarification(bullet_text, facts):
            return RewriteResult(
                rewritten_text=bullet_text, needs_user_clarification=True, clarification_question=question
            )

        async def produce(avoid: list[str]) -> str:
            answer = await ask(
                model,
                "rewrite",
                SYSTEM,
                {"bullet": bullet_text, "facts": _plain(facts), "avoid": avoid},
            )
            return str(answer.get("rewritten_text") or "")

        text = await write_locked(model, produce, facts=facts, sources=[bullet_text])
        return RewriteResult(rewritten_text=text, fact_refs=fact_refs(text, facts))


def _plain(facts: list[dict[str, Any]]) -> list[dict[str, str]]:
    return [{k: str(f.get(k) or "") for k in ("type", "value", "context")} for f in facts]
