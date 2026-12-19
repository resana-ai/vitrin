"""Cover letters written from confirmed facts only."""

from __future__ import annotations

import re
from typing import Any

from pydantic import BaseModel, Field
from vitrin_ai.fact_lock.validator import write_locked
from vitrin_ai.llm import ChatModel, ask
from vitrin_ai.pipeline.rewriter import _plain, fact_refs

SYSTEM = (
    "You write a cover letter in `language` (fa or en), in the first person, with the given tone, about `words` words. "
    "Address the company by name when it is given, otherwise use a neutral greeting. Everything about the candidate "
    "must come from `facts`: no other skill, number, employer, result or adjective of rank. Connect `matched` "
    "requirements to those facts. Do not mention a requirement the candidate lacks. Do not sign the letter: the name is added afterwards. No placeholders or brackets. "
    '`avoid` lists what an earlier try wrongly added. Answer {"content": "…"}.'
)
_PLACEHOLDER = re.compile(r"\[[^\]\n]{1,60}\]|\{\{.*?\}\}|<[A-Za-z _]{2,40}>")


class CoverLetterResult(BaseModel):
    content: str
    fact_refs: list[str] = Field(default_factory=list)


class CoverLetterGenerator:
    """Generates cover letters referencing the person's confirmed facts and the job's requirements."""

    async def generate(
        self,
        candidate_name: str,
        job_title: str,
        company_name: str,
        requirements: list[dict[str, Any]],
        coverage: dict[str, list[str]],
        confirmed_facts: list[dict[str, Any]],
        model: ChatModel,
        *,
        tone: str = "formal",
        length: str = "standard",
        language: str = "en",
    ) -> CoverLetterResult:
        have = {name.lower() for name in coverage.get("have", [])}
        matched = [str(r["name"]) for r in requirements if str(r.get("name", "")).lower() in have]

        async def produce(avoid: list[str]) -> str:
            answer = await ask(
                model,
                "cover_letter",
                SYSTEM,
                {
                    "language": language,
                    "tone": tone,
                    "words": 150 if length == "short" else 300,
                    "job_title": job_title,
                    "company": company_name,
                    "matched": matched,
                    "facts": _plain(confirmed_facts),
                    "avoid": avoid,
                },
            )
            text = str(answer.get("content") or "")
            return "" if _PLACEHOLDER.search(text) else text

        # the names on the envelope are given, not claimed
        given = [f"{job_title} . {company_name}"]
        text = await write_locked(model, produce, facts=confirmed_facts, sources=given)
        return CoverLetterResult(content=f"{text}\n\n{candidate_name}".strip(), fact_refs=fact_refs(text, confirmed_facts))
