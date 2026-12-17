"""What goes into a tool and what comes out of it, in a shape a language model can use.

Models write "null" or "none" for what the person did not say, and ask for more rows than a list gives. And Core cuts
an answer after 12,000 characters, anywhere and without a word to the person, so a longer one is shortened here and
says what is missing.
"""

import json
from typing import Any

from mcp.server.mcpserver.exceptions import ToolError
from mcp.types import CallToolResult, TextContent

MOST = 11_000  # characters of one answer; Core adds a few hundred
NOT_SAID = ("null", "none", "undefined")
CUT = " more characters on the page]"


def asked(schema: dict[str, Any], given: dict[str, Any], *, reads: bool) -> dict[str, Any]:
    """The arguments without those that say nothing, and with a limit the tool can take."""
    known, needed = schema.get("properties") or {}, schema.get("required") or ()
    if not reads and CUT in json.dumps(given, ensure_ascii=False):
        raise ToolError(
            "cut_text: this text was shortened for you, so saving it would lose the rest. Nothing was done"
        )
    out = {}
    for name, value in given.items():
        kind = known.get(name)
        if isinstance(value, str) and kind is not None and name not in needed:
            said = value.strip()
            # an empty text may be meant: it clears the field
            empty = not said and (reads or not _free_text(kind))
            if empty or (said.lower() in NOT_SAID and not _offers(kind, said)):
                continue
        if name == "limit" and reads:
            if kind is None:
                continue  # the list has a fixed length and says when there is more
            value = _within(value, kind)
        out[name] = value
    return out


def _offers(kind: dict[str, Any], said: str) -> bool:
    """Whether the word itself is one of the values to choose from."""
    return any(said in (*k.get("enum", ()), k.get("const")) for k in [kind, *kind.get("anyOf", [])])


def _free_text(kind: dict[str, Any]) -> bool:
    return any(
        k.get("type") == "string" and not {"format", "enum"} & k.keys()
        for k in [kind, *kind.get("anyOf", [])]
    )


def _within(value: Any, kind: dict[str, Any]) -> Any:
    try:
        number = int(value)
    except (TypeError, ValueError):
        return value
    return max(kind.get("minimum", number), min(kind.get("maximum", number), number))


def _size(value: Any) -> int:
    return len(json.dumps(value, ensure_ascii=False, default=str))


def _texts(value: Any, most: int) -> Any:
    if isinstance(value, str) and len(value) > most + 100:
        return f"{value[:most]}… [{len(value) - most}{CUT}"
    if isinstance(value, list):
        return [_texts(item, most) for item in value]
    return {k: _texts(v, most) for k, v in value.items()} if isinstance(value, dict) else value


def _lists(value: Any, path: str = "") -> list[tuple[int, str, list[Any]]]:
    if isinstance(value, dict):
        return [found for k, v in value.items() for found in _lists(v, f"{path}.{k}".strip("."))]
    if isinstance(value, list):
        return [(_size(value), path, value)] + [
            found for item in value for found in _lists(item, path)
        ]
    return []


def shortened(answer: dict[str, Any]) -> dict[str, Any]:
    """Long texts first, then the ends of the longest lists, and the answer says so."""
    if _size(answer) <= MOST:
        return answer
    for most in (4000, 2000, 1000, 500):
        answer = _texts(answer, most)
        if _size(answer) <= MOST - 500:
            break
    gone: dict[str, int] = {}
    while _size(answer) > MOST - 500:
        found = [one for one in _lists(answer) if len(one[2]) > 1]
        if not found:
            answer = _texts(answer, 100)
            break
        _, path, rows = max(found, key=lambda one: one[0])
        keep = len(rows) // 2
        gone[path] = gone.get(path, 0) + len(rows) - keep
        del rows[keep:]
    said = "This answer was too long. Tell the person that you did not see all of it, and give them the page."
    return answer | {"shortened": {"not_shown": gone, "note": said} if gone else {"note": said}}


def fitted(result: Any) -> Any:
    if not isinstance(result, CallToolResult) or result.is_error or not result.content:
        return result
    text = getattr(result.content[0], "text", "")
    if len(text) <= MOST:
        return result
    try:
        answer = json.loads(text)
    except ValueError:
        return result
    if not isinstance(answer, dict) or _size(answer) <= MOST:
        return result
    answer = shortened(answer)
    said = [TextContent(type="text", text=json.dumps(answer, ensure_ascii=False))]
    kept = answer if result.structured_content is not None else None
    return result.model_copy(update={"content": said, "structured_content": kept})
