"""Opt-in, typed return values for short writing tasks. No function is executed."""

import json
from typing import Annotated, Any

from pydantic import BaseModel, ConfigDict, Field, ValidationError
from vitrin_ai.llm import AIUnavailable

Text = Annotated[str, Field(min_length=1, max_length=3500)]


class _Answer(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, str_strip_whitespace=True)


class _Rewrite(_Answer):
    rewritten_text: Text


class _Translation(_Answer):
    translated_text: Text


class _Letter(_Answer):
    content: Text


class _Check(_Answer):
    supported: bool
    unsupported: list[Text]


class _Job(_Answer):
    company: str = ""
    position: str = ""
    start_date: str = ""
    end_date: str = ""
    highlights: list[Text] = Field(default_factory=list)


class _Course(_Answer):
    institution: str = ""
    degree: str = ""
    field_of_study: str = ""
    start_date: str = ""
    end_date: str = ""


class _Project(_Answer):
    name: str = ""
    description: str = ""


class _Certificate(_Answer):
    name: str = ""
    issuer: str = ""
    issue_date: str = ""


class _Story(_Answer):
    full_name: str = ""
    headline: str = ""
    summary: str = ""
    experience: list[_Job] = Field(default_factory=list)
    education: list[_Course] = Field(default_factory=list)
    skills: list[Text] = Field(default_factory=list)
    projects: list[_Project] = Field(default_factory=list)
    certificates: list[_Certificate] = Field(default_factory=list)
    languages: list[Text] = Field(default_factory=list)


_ANSWERS: dict[str, type[_Answer]] = {
    "structure": _Story,
    "rewrite": _Rewrite,
    "translate": _Translation,
    "cover_letter": _Letter,
    "fact_check": _Check,
}


def response_tool(task: str) -> dict[str, Any]:
    return {
        "type": "function",
        "function": {
            "name": f"return_{task}",
            "description": "Return only the requested JSON answer. This has no external effect.",
            "parameters": _ANSWERS[task].model_json_schema(),
        },
    }


def read_answer(task: str, message: dict[str, Any]) -> str:
    """Accept one output in the requested shape. Do not dispatch anything or retry here."""
    error = AIUnavailable("The AI service gave no usable answer")
    if not isinstance(message, dict) or message.get("refusal") or message.get("function_call"):
        raise error
    raw = message.get("content")
    calls = message.get("tool_calls")
    if calls is not None and calls != []:
        if not isinstance(calls, list) or len(calls) != 1 or raw not in (None, ""):
            raise error
        call = calls[0]
        if not isinstance(call, dict) or call.get("type") != "function":
            raise error
        function = call.get("function")
        if not isinstance(function, dict) or function.get("name") != f"return_{task}":
            raise error
        raw = function.get("arguments")
    if not isinstance(raw, str) or len(raw) > 40_000:
        raise error
    try:
        answer = _ANSWERS[task].model_validate_json(raw, strict=True)
    except ValidationError:
        raise error from None
    values = answer.model_dump(exclude_unset=True)
    if not values or (isinstance(answer, _Story) and not any(values.values())):
        raise error
    if isinstance(answer, _Check) and answer.supported == bool(answer.unsupported):
        raise error
    return json.dumps(values, ensure_ascii=False)
