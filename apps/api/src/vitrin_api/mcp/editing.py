"""Changes to a résumé's content, one place at a time, and each in words the person can check.

A program cannot know what a person said in a chat. So new words go through ``put``, which says exactly what stood
there and what would stand there, and the tool that uses it waits for the person's yes in every case. ``arrange``
only hides, shows, moves or removes what is there: it cannot bring a new word in.
"""

import re
from typing import Annotated, Any, Literal

from pydantic import BaseModel, Field

from vitrin_api.render.design import Design
from vitrin_api.services.resume_service import MORE_SECTIONS, SECTIONS

LISTS = (*SECTIONS, *MORE_SECTIONS, "custom")
HIDDEN_KEYS = frozenset({"email", "phone", "demographics", "avatar_url"})
NOT_TEXT = frozenset({"hidden", "fact_refs", "photo", "avatar_url", "id"})
_PERSIAN = re.compile(r"[\u0600-\u06ff]")

Place = Annotated[
    str,
    Field(
        pattern=r"^/[^/]+/.+",
        max_length=200,
        description="Where in the content of get_resume, as a JSON Pointer: /experience/0/highlights/1/text/fa",
    ),
]


class EditError(ValueError):
    """What is wrong, for the assistant to correct."""


class Change(BaseModel):
    """One new text, exactly as the person said it or read it."""

    place: Place = Field(
        description="Where in the content of get_resume, as a JSON Pointer. A text: /basics/headline/en. A new line or "
        "entry ends with /-: /experience/0/highlights/- or /experience/-. A section heading: /design/titles/skills/fa"
    )
    now: str | None = Field(
        default=None, max_length=10_000, description="The text that stands there now, word for word. Empty when new"
    )
    new: str | int | bool | dict[str, Any] = Field(
        description="The new text. For a new entry an object like the others in that section"
    )


class Step(BaseModel):
    """One change of order or visibility."""

    place: Place
    action: Literal["hide", "show", "move", "remove"]
    words: str | None = Field(
        default=None, max_length=500, description="A few words that stand there now, so that the right one is changed"
    )
    to: int | None = Field(default=None, ge=0, le=200, description="Only for move: the new position, from 0")


def _private(parts: list[str]) -> bool:
    return parts[0] in ("basics", "references") and bool(HIDDEN_KEYS & set(parts))


def for_agent(value: Any, top: str = "") -> Any:
    """Content without what the assistant does not need: the person's address, phone and birth details, and those of
    the people who recommend them. ``saved`` says that a value is there."""
    if isinstance(value, list):
        return [for_agent(item, top) for item in value]
    if not isinstance(value, dict):
        return value
    out = {}
    for key, item in value.items():
        place = top or key
        if key in HIDDEN_KEYS and place in ("basics", "references"):
            out[key] = "(saved, not shown)" if item else None
        else:
            out[key] = for_agent(item, place)
    return out


def words_of(node: Any) -> str:
    """All the texts of one place, without contact details."""
    if isinstance(node, dict):
        kept = (v for k, v in node.items() if k not in HIDDEN_KEYS | NOT_TEXT)
        return " ".join(t for t in map(words_of, kept) if t)
    if isinstance(node, list):
        return " ".join(t for t in map(words_of, node) if t)
    return "" if node is None or isinstance(node, bool) else str(node)


def _same(a: str, b: str) -> bool:
    return " ".join(a.split()) == " ".join(b.split())


def _short(text: str, size: int = 80) -> str:
    text = " ".join(text.split())
    return text if len(text) <= size else text[: size - 1] + "…"


def _parts(place: str) -> list[str]:
    parts = [p.replace("~1", "/").replace("~0", "~") for p in place[1:].split("/")]
    if parts[0] not in ("basics", *LISTS) and parts[:2] != ["design", "titles"]:
        raise EditError(f"wrong_place: {place} is not a text of the résumé. Read it with get_resume")
    if parts[0] == "design" and len(parts) != 4:
        raise EditError("wrong_place: a heading is at /design/titles/<section>/fa or /en")
    return parts


def _at(node: Any, part: str, place: str) -> Any:
    if isinstance(node, dict) and node.get(part) is not None:
        return node[part]
    if isinstance(node, list) and part.isdigit() and int(part) < len(node):
        return node[int(part)]
    raise EditError(f"wrong_place: there is no {place} in the résumé. Read it with get_resume")


def _row(section: str, text: str) -> Any:
    """A line or a skill given as plain text, in the shape the résumé keeps."""
    said = {"fa" if _PERSIAN.search(text) else "en": text}
    return {"text": said} if section == "highlights" else {"language" if section == "languages" else "name": said}


def _clean(value: Any) -> Any:
    """Marks that only Vitrin sets cannot come with a new entry."""
    if isinstance(value, dict):
        return {k: _clean(v) for k, v in value.items() if k not in ("hidden", "fact_refs")}
    return [_clean(v) for v in value] if isinstance(value, list) else value


def put(content: dict[str, Any], change: Change) -> str:
    """Writes one new text into ``content`` and returns what the person reads before they say yes."""
    parts = _parts(change.place)
    *way, last = parts
    if last in NOT_TEXT:
        raise EditError(f"wrong_place: {last} is not a text; use design_resume or arrange_resume")
    node: Any = content
    for index, part in enumerate(way):
        if isinstance(node, dict) and node.get(part) is None:
            after = parts[index + 1]
            node[part] = [] if after == "-" else {}
        node = _at(node, part, change.place)
    new = _clean(change.new)
    if new in ("", {}):
        raise EditError("empty: to take a text away use arrange_resume with remove")
    where = "/".join(parts)
    if isinstance(node, list) and last == "-":
        if isinstance(new, str) and way[-1] in ("highlights", "skills", "languages"):
            new = _row(way[-1], new)
        if not isinstance(new, dict):
            raise EditError(f"wrong_value: a new entry at {change.place} is an object like the others in that list")
        node.append(new)
        return f"New in {'/'.join(way)}: «{_told(new)}»"
    if not isinstance(node, (dict, list)):
        raise EditError(f"wrong_place: the text stands at /{'/'.join(way)}, without /{last}")
    old = _at(node, last, change.place) if isinstance(node, list) else node.get(last)
    if isinstance(old, (dict, list)):
        inner = ", ".join(f"{change.place}/{key}" for key in (old if isinstance(old, dict) else range(len(old))))
        raise EditError(f"wrong_place: name one text inside it: {inner[:600]}")
    if isinstance(new, dict) and old is not None:
        raise EditError(f"wrong_value: {change.place} holds one text, not an object")
    before = "" if old is None else str(old)
    if _private(parts):
        said = f"{where}: «{_told(new)}»" + (" in place of the one that is saved" if before else "")
    else:
        if not _same(change.now or "", before):
            stands = f"says «{before}»" if before else "is empty"
            raise EditError(f"text_differs: {change.place} {stands}. Send that as now, and check with the person")
        said = f"{where}: «{before}» → «{_told(new)}»" if before else f"{where}: «{_told(new)}»"
    if isinstance(node, list):
        node[int(last)] = new
    else:
        node[last] = new
    return said


def line_at(content: dict[str, Any], place: str) -> str:
    """The text at one place, as the résumé has it."""
    node: Any = content
    for part in _parts(place):
        node = _at(node, part, place)
    if not isinstance(node, str) or not node.strip():
        raise EditError(f"wrong_place: {place} is not one text. Read the résumé with get_resume")
    return node


def _told(value: Any) -> str:
    """A new value in full, contact details too: the person must see all they agree to."""
    if isinstance(value, dict):
        return "; ".join(f"{key}: {_told(item)}" for key, item in value.items())
    return ", ".join(map(_told, value)) if isinstance(value, list) else str(value)


def arrange(content: dict[str, Any], step: Step) -> str:
    """Hides, shows, moves or removes one thing. Returns what was done, in words."""
    parts = _parts(step.place)
    if parts[0] == "design":
        raise EditError("wrong_place: use design_resume for the design")
    *way, last = parts
    parent: Any = content
    for part in way:
        parent = _at(parent, part, step.place)
    node = _at(parent, last, step.place)
    text = words_of(node)
    if not _private(parts):
        given = " ".join((step.words or "").split()).casefold()
        if not given or given not in " ".join(text.split()).casefold():
            raise EditError(f"text_differs: at {step.place} stands «{_short(text)}». Send some of these words as words")
    name = "a contact detail" if _private(parts) else f"«{_short(text)}»"
    if isinstance(parent, dict):
        if step.action != "remove":
            raise EditError(f"wrong_place: only a line or an entry of a list can be hidden or moved, not {step.place}")
        if isinstance(node, list) or (isinstance(node, dict) and not set(node) <= {"fa", "en"}):
            raise EditError(f"wrong_place: {step.place} holds several things; remove them one by one")
        del parent[last]
        return f"removed {name}"
    index = int(last)
    if step.action == "remove":
        del parent[index]
        return f"removed {name}"
    if step.action == "move":
        if step.to is None or step.to >= len(parent):
            raise EditError(f"wrong_position: to is a position from 0 to {len(parent) - 1}")
        parent.insert(step.to, parent.pop(index))
        return f"moved {name} to position {step.to}"
    if parts[0] == "basics":
        raise EditError("wrong_place: a link of the contact details cannot be hidden; remove it")
    row = node if isinstance(node, dict) else {"text" if way[-1] == "highlights" else "name": node}
    row = {key: value for key, value in row.items() if key != "hidden"}
    parent[index] = {**row, "hidden": True} if step.action == "hide" else row
    return f"{'hid' if step.action == 'hide' else 'showed'} {name}"


def restyle(content: dict[str, Any], given: dict[str, Any]) -> dict[str, Any]:
    """The design with the chosen values over the saved ones; everything else as it is."""
    saved = content.get("design")
    wanted = {key: value for key, value in given.items() if key in Design.model_fields}
    return {**content, "design": {**(saved if isinstance(saved, dict) else {}), **wanted}}
