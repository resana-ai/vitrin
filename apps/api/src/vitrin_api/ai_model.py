"""The model behind Vitrin's AI, which is Core's gateway. Vitrin holds no model key and picks no vendor."""

import json
import os
from typing import Annotated, Any

import structlog
from fastapi import Depends
from vitrin_ai.llm import AIUnavailable, ChatModel
from vitrin_ai.pii import PIIMasker

from vitrin_api.answer_format import read_answer, response_tool
from vitrin_api.core_client import CoreError, get_core_client

log = structlog.get_logger()

# Core's routes; it decides which model each one is
ROUTES = {"requirements": "fast"}
DEFAULT_ROUTE = "smart"
BRIEF_OUTPUT = 2200


def _brief(task: str, messages: list[dict[str, str]]) -> bool:
    """Keep the larger route for long stories, multiple records and unknown shapes.

    Short, single-item work fits the fast route, whose low reasoning budget
    leaves time for the structured answer and a separate factual check.
    """
    if task not in {"structure", "cover_letter", "rewrite", "translate", "fact_check"}:
        return False
    if [m.get("role") for m in messages] != ["system", "user"]:
        return False
    raw = messages[-1].get("content", "")
    if len(raw) > 1600:
        return False
    try:
        data = json.loads(raw)
    except ValueError:
        return False
    if not isinstance(data, dict):
        return False
    if task == "fact_check":
        # A letter also supplies the short job and employer line as context.
        sources = data.get("sources")
        return (
            isinstance(sources, list)
            and 1 <= len(sources) <= 2
            and all(isinstance(source, str) and len(source) <= 360 and "\n" not in source for source in sources)
        )
    if task in {"cover_letter", "rewrite"}:
        facts = data.get("facts")
        if not isinstance(facts, list) or len(facts) > 1:
            return False
        if task == "cover_letter":
            matched = data.get("matched")
            return data.get("words") == 150 and isinstance(matched, list) and len(matched) <= 1
    text = data.get("bullet" if task == "rewrite" else "text")
    return isinstance(text, str) and 0 < len(text) <= 360 and "\n" not in text


class CoreChat:
    def __init__(self) -> None:
        self._masker = PIIMasker()

    async def complete(self, messages: list[dict[str, str]], *, task: str) -> str:
        brief = _brief(task, messages)
        body: dict[str, Any] = {
            "model": "fast" if brief else ROUTES.get(task, DEFAULT_ROUTE),
            "messages": self._masker.mask_messages(messages),
            "max_tokens": BRIEF_OUTPUT if brief else 4000,
            "response_format": {"type": "json_object"},
        }
        # Enabled only when the configured Core route supports function output.
        # Business actions and credentials are never supplied to this adapter.
        typed = brief and os.environ.get("VITRIN_AI_TYPED_OUTPUT") == "1"
        if typed:
            del body["response_format"]
            body["tools"] = [response_tool(task)]
        if not brief:
            body["temperature"] = 0 if task in ("fact_check", "requirements", "structure") else 0.3
        try:
            answer = await get_core_client().call("POST", "/ai/openai/v1/chat/completions", timeout=95, json=body)
            if typed:
                choices = answer["choices"]
                if len(choices) != 1 or choices[0]["finish_reason"] not in ("stop", "tool_calls"):
                    raise AIUnavailable("The AI service gave no completed answer")
                return read_answer(task, choices[0]["message"])
            content = answer["choices"][0]["message"]["content"]
        except CoreError as exc:
            log.warning("ai_unavailable", task=task, status=exc.status, code=exc.code)
            raise AIUnavailable("The AI service is unavailable right now") from exc
        except (KeyError, IndexError, TypeError) as exc:
            raise AIUnavailable("The AI service gave no answer") from exc
        if not isinstance(content, str) or not content.strip():
            raise AIUnavailable("The AI service gave no answer")
        return content


def get_model() -> ChatModel:
    return CoreChat()


Model = Annotated[ChatModel, Depends(get_model)]
