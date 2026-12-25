"""Private Core output-only schema. Never execute an instruction in the returned value."""

import json

import pytest
from api_doubles import FakeCore
from vitrin_ai.llm import AIUnavailable
from vitrin_api import ai_model

pytestmark = pytest.mark.integration


def prompt(task: str) -> list[dict[str, str]]:
    data = {
        "structure": {"text": "I write documentation for internal tools."},
        "translate": {"text": "I write documentation."},
        "rewrite": {"bullet": "I wrote documentation.", "facts": []},
        "cover_letter": {"words": 150, "facts": [{}], "matched": []},
        "fact_check": {"sources": ["I wrote documentation."], "text": "I write documentation."},
    }
    return [
        {"role": "system", "content": "Résumé writing. Contact person@example.com"},
        {"role": "user", "content": json.dumps(data[task])},
    ]


def field(task: str, obj: dict[str, object]) -> dict[str, object]:
    return {"type": "function", "function": {"name": f"return_{task}", "arguments": json.dumps(obj)}}


@pytest.mark.parametrize(
    ("task", "output"),
    [
        ("rewrite", {"rewritten_text": "Wrote documentation."}),
        ("translate", {"translated_text": "مستندات می‌نویسم."}),
        ("cover_letter", {"content": "I write documentation."}),
        ("fact_check", {"supported": False, "unsupported": ["Missing"]}),
        ("fact_check", {"supported": True, "unsupported": []}),
        ("structure", {"experience": [{"company": "Marble Lab", "highlights": ["Wrote documentation."]}]}),
    ],
)
async def test_constrained_result_never_dispatched(
    monkeypatch: pytest.MonkeyPatch, core: FakeCore, task: str, output: dict[str, object],
) -> None:
    monkeypatch.setenv("VITRIN_AI_TYPED_OUTPUT", "1")
    choice = {"finish_reason": "tool_calls", "message": {"tool_calls": [field(task, output)]}}
    core.replies["/ai/openai/v1/chat/completions"] = (200, {"choices": [choice]})
    assert json.loads(await ai_model.CoreChat().complete(prompt(task), task=task)) == output
    (sent,) = core.named("/ai/")
    (tool,) = sent["tools"]
    assert tool["function"]["name"] == f"return_{task}"
    assert tool["function"]["parameters"]["additionalProperties"] is False
    assert not {"tool_choice", "response_format"} & sent.keys()
    assert "person@example.com" not in json.dumps(sent)


@pytest.mark.parametrize(
    "message",
    [
        {"content": "{}"},
        {"content": '{"supported": "true", "unsupported": []}'},
        {"content": '{"supported": true, "unsupported": ["an unsupported claim"]}'},
        {"content": '{"supported": true, "unsupported": [], "send": true}'},
        {"tool_calls": [field("send", {"supported": True, "unsupported": []})]},
        {"tool_calls": [field("fact_check", {"supported": True, "unsupported": []})] * 2},
        {"tool_calls": [{"type": "function", "function": {"name": "return_fact_check", "arguments": "{}"}}]},
        {"tool_calls": [None]},
        {"tool_calls": None, "function_call": {"name": "forward"}},
        {"refusal": "Cannot answer"},
    ],
)
async def test_rejects_malformed_ambiguous_or_action_like_replies(
    monkeypatch: pytest.MonkeyPatch, core: FakeCore, message: dict[str, object],
) -> None:
    monkeypatch.setenv("VITRIN_AI_TYPED_OUTPUT", "1")
    choice = {"finish_reason": "stop", "message": message}
    core.replies["/ai/openai/v1/chat/completions"] = (200, {"choices": [choice]})
    with pytest.raises(AIUnavailable):
        await ai_model.CoreChat().complete(prompt("fact_check"), task="fact_check")
    assert len(core.named("/ai/")) == 1


async def test_large_stories_keep_json_mode(monkeypatch: pytest.MonkeyPatch, core: FakeCore) -> None:
    monkeypatch.setenv("VITRIN_AI_TYPED_OUTPUT", "1")
    message = prompt("structure")
    message[-1]["content"] = json.dumps({"text": "a" * 361})
    core.replies["/ai/openai/v1/chat/completions"] = (200, {"choices": [{"message": {"content": "{}"}}]})
    assert await ai_model.CoreChat().complete(message, task="structure") == "{}"
    (sent,) = core.named("/ai/")
    assert "tools" not in sent
    assert sent["response_format"] == {"type": "json_object"}
