"""A chat model for tests: scripted answers per task."""

import json
from typing import Any

from vitrin_ai.llm import AIUnavailable


class ScriptedModel:
    """The judge agrees unless told otherwise. A task without a script is an outage. A list answers in turn."""

    def __init__(self, **answers: Any) -> None:
        self.answers: dict[str, Any] = {"fact_check": {"supported": True, "unsupported": []}, **answers}
        self.asked: list[tuple[str, dict[str, Any]]] = []

    async def complete(self, messages: list[dict[str, str]], *, task: str) -> str:
        data = json.loads(messages[-1]["content"])
        self.asked.append((task, data))
        if task not in self.answers:
            raise AIUnavailable("not scripted")
        answer = self.answers[task]
        if isinstance(answer, list):
            answer = answer.pop(0) if len(answer) > 1 else answer[0]
        return json.dumps(answer(data) if callable(answer) else answer, ensure_ascii=False)

    def said(self, task: str) -> list[dict[str, Any]]:
        return [data for name, data in self.asked if name == task]
