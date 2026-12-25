"""What a model writes for "not said", and answers too long for Core."""

import json
from typing import Any

import pytest
from mcp.server.mcpserver.exceptions import ToolError
from mcp.types import CallToolResult, TextContent
from vitrin_api.mcp.fit import MOST, asked, fitted

SCHEMA = {
    "required": ["title"],
    "properties": {
        "title": {"type": "string"},
        "note": {"anyOf": [{"type": "string"}, {"type": "null"}]},
        "mentor": {"anyOf": [{"type": "string", "format": "uuid"}, {"type": "null"}]},
        "state": {"type": "string", "enum": ["none", "open"]},
        "limit": {"type": "integer", "maximum": 20, "minimum": 1},
    },
}


def test_what_was_not_said_is_left_out() -> None:
    given = {"title": "none", "note": "null", "mentor": "", "state": "none", "limit": "100"}
    assert asked(SCHEMA, given, reads=True) == {"title": "none", "state": "none", "limit": 20}
    # when something is written, an empty text may be meant
    assert asked(SCHEMA, {"note": "", "mentor": "None"}, reads=False) == {"note": ""}
    assert asked({"properties": {}}, {"limit": 100, "x": 1}, reads=True) == {"x": 1}


def _answer(value: dict[str, Any]) -> CallToolResult:
    text = TextContent(type="text", text=json.dumps(value, ensure_ascii=False, indent=2))
    return CallToolResult(content=[text], structured_content=value)


@pytest.mark.parametrize(
    "value",
    [
        {"items": [{"id": i, "text": "متن " * 30} for i in range(400)], "page": "https://x.test"},
        {"letter": {"body": "a" * 50_000}, "page": "https://x.test"},
        {"content": {"work": [{"lines": ["b" * 90] * 30}] * 20}, "page": "https://x.test"},
    ],
)
def test_a_long_answer_fits_and_says_what_is_missing(value: dict[str, Any]) -> None:
    whole = json.dumps(value)
    out = fitted(_answer(value))
    said = json.loads(out.content[0].text)
    assert said == out.structured_content
    assert len(json.dumps(said, ensure_ascii=False)) <= MOST
    assert said["page"] == "https://x.test"
    assert "note" in said["shortened"]
    if "items" in value:
        assert len(said["items"]) + said["shortened"]["not_shown"]["items"] == 400
    assert len(whole) > MOST


def test_a_short_answer_is_left_alone() -> None:
    out = _answer({"a": 1})
    assert fitted(out) is out


def test_a_shortened_text_is_never_saved() -> None:
    cut = fitted(_answer({"body": "a" * 50_000})).structured_content["body"]
    with pytest.raises(ToolError, match="cut_text"):
        asked(SCHEMA, {"title": cut}, reads=False)
