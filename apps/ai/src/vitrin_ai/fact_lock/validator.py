"""Fact Lock: no generated sentence may say something the person did not.

Two tiers, and a text must pass both. The first is deterministic: every number, name, tool and claim of
rank in the candidate text must occur in the person's own words. The second asks a model whether each
statement follows from those words; anything but a clear yes is a no.
"""

from __future__ import annotations

import re
from collections.abc import Awaitable, Callable, Sequence
from decimal import Decimal
from typing import Any

from pydantic import BaseModel, Field
from vitrin_ai.lexicon import DIGITS, find_terms, fold
from vitrin_ai.llm import ChatModel, FactLockFailed, ask

type Quantity = tuple[str, str]  # value, unit


class ValidationResult(BaseModel):
    """Result of Fact-Lock verification."""

    is_valid: bool
    unsupported_entities: list[str] = Field(default_factory=list)
    question_prompt: str | None = None


_NUMBER = re.compile(
    r"(?<![\w.])(?P<currency>[$€£]\s?)?(?P<number>\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)"
    r"(?P<scale>\s?(?:k|m|b|thousand|million|billion|هزار|میلیون|میلیارد)(?!\w))?"
    r"(?P<unit>\s?%|\s?(?:percent|درصد)(?!\w)|x(?!\w)|\s?برابر(?!\w)|\+)?",
    re.IGNORECASE,
)
_SCALES = {"k": 3, "thousand": 3, "هزار": 3, "m": 6, "million": 6, "میلیون": 6, "b": 9, "billion": 9, "میلیارد": 9}
_WORDS = {
    word: (str(value), "")
    for value, words in {
        2: "two دو", 3: "three سه", 4: "four چهار", 5: "five پنج", 6: "six شش", 7: "seven هفت", 8: "eight هشت",
        9: "nine", 10: "ten ده", 11: "eleven یازده", 12: "twelve دوازده", 15: "fifteen پانزده", 20: "twenty بیست",
        30: "thirty سی", 40: "forty چهل", 50: "fifty پنجاه", 100: "hundred صد", 1000: "thousand",
    }.items()
    for word in words.split()
}  # fmt: skip
_WORDS |= {
    **dict.fromkeys(("doubled", "doubling", "double", "twice", "twofold"), ("2", "x")),
    **dict.fromkeys(("tripled", "tripling", "triple", "threefold"), ("3", "x")),
    **dict.fromkeys(("quadrupled", "fourfold"), ("4", "x")),
    **dict.fromkeys(("halved", "halving", "half", "نصف"), ("50", "%")),
    **dict.fromkeys(("dozens", "ده‌ها", "دهها"), ("many", "10")),
    **dict.fromkeys(("hundreds", "صدها"), ("many", "100")),
    **dict.fromkeys(("thousands", "هزاران"), ("many", "1000")),
    **dict.fromkeys(("millions", "میلیونها"), ("many", "1000000")),
}

# saying one of these needs one of the same line in the person's own words
_CLAIMS = [
    set(line.split())
    for line in (
        "led lead leads leader leading leadership managed manage manages manager managing management directed "
        "director headed spearheaded supervised supervisor mentored mentor head رهبری رهبر مدیریت مدیر سرپرستی "
        "سرپرست هدایت راهبری",
        "expert expertise mastery guru world-class خبره استاد",
        "senior principal staff ارشد",
        "certified certification certificate گواهی گواهینامه مدرک",
        "award awarded awards award-winning prize جایزه برنده",
        "founder founded co-founded cofounder بنیانگذار موسس مؤسس",
        "architect architected معمار",
        "revenue profit درآمد سود",
        "patent patented اختراع",
        "phd doctorate دکترا دکتری",
    )
]

# capitalised only because they start a sentence, or are always capitalised
_PLAIN = set(
    "a an the i my me we our you your he she it its they their this that these those as at by for from in into of on "
    "onto over through throughout to under up with within without while when where after before during since and or "
    "but so if is are was were be been am have has had do does did can could would will may also both each every "
    "all any more most many much built wrote ran drove cut grew set made took won kept held brought gave found put "
    "began chose taught sold bought rebuilt oversaw full key core strong clear dear sincerely regards best kind "
    "thank thanks hello hi hiring team application position role job company experience work looking forward please "
    "yours faithfully respectfully currently recently previously additionally moreover furthermore however "
    "finally first during beyond across alongside together using responsible work design build develop create "
    "deliver maintain improve reduce increase implement support help".split()
)
_LATIN = re.compile(r"[A-Za-z][A-Za-z0-9+#.&'’]*")


def _quantities(text: str) -> dict[Quantity, str]:
    """Every amount as (value, unit) with the words that express it."""
    text = text.translate(DIGITS)
    found: dict[Quantity, str] = {}
    for match in _NUMBER.finditer(text):
        value = Decimal(match["number"].replace(",", ""))
        if match["scale"]:
            value *= 10 ** _SCALES[match["scale"].strip().lower()]
        unit = (match["unit"] or "").strip().lower()
        unit = {"percent": "%", "درصد": "%", "برابر": "x"}.get(unit, unit)
        currency = (match["currency"] or "").strip()
        found[(format(value.normalize(), "f"), currency + unit)] = match.group(0).strip()
    for word in re.findall(r"[^\W\d_]+(?:-[^\W\d_]+)*", fold(text)):
        if word in _WORDS:
            found.setdefault(_WORDS[word], word)
    return found


def _names(text: str) -> list[tuple[str, bool]]:
    """Latin words that read as names, and whether each only starts a sentence."""
    persian = len(re.findall(r"[\u0600-\u06ff]", text)) > len(re.findall(r"[A-Za-z]", text))
    out = []
    for match in _LATIN.finditer(text):
        word = re.sub(r"['’]s?$", "", match.group(0)).rstrip(".&'’")
        if not word:
            continue
        before = text[: match.start()].rstrip(" \t\"'“”(*•-–—")
        starts = not before or before[-1] in ".!?:;\n"
        if persian or not word.islower():
            out.append((word, starts))
    return out


def _words(text: str) -> set[str]:
    return set(re.findall(r"[^\W_]+(?:-[^\W_]+)*|[a-z][a-z0-9+#.]*[a-z0-9+#]", fold(text)))


class FactLockValidator:
    """The deterministic tier."""

    def extract_metrics(self, text: str) -> set[str]:
        """The amounts written in ``text``, years and dates included."""
        return {shown.lower() for shown in _quantities(text).values()}

    def amounts(self, text: str) -> set[Quantity]:
        """Normalized value and unit, including equivalent Persian and English amounts."""
        return set(_quantities(text))

    def validate(
        self, candidate_text: str, source_facts: list[dict[str, Any]], sources: Sequence[str] = ()
    ) -> ValidationResult:
        """``source_facts`` are confirmed facts (``value``, ``context``); ``sources`` other words of the person."""
        said = "\n".join(
            [*(f"{f.get('value', '')} . {f.get('context', '')}" for f in source_facts), *sources]
        )
        unsupported = self._unsupported(candidate_text, said)
        if not unsupported:
            return ValidationResult(is_valid=True)
        listed = ", ".join(unsupported)
        return ValidationResult(
            is_valid=False,
            unsupported_entities=unsupported,
            question_prompt=f"These are not in your confirmed facts: {listed}. If they are true, add them as facts first.",
        )

    def _unsupported(self, candidate: str, said: str) -> list[str]:
        out: list[str] = []
        known_amounts = _quantities(said)
        out += [shown for amount, shown in _quantities(candidate).items() if amount not in known_amounts]

        known_terms, terms = find_terms(said), find_terms(candidate)
        out += [name for name in terms if name not in known_terms]

        known_words = _words(said)
        term_words = {word for name in terms for word in _words(name)}
        for word, starts in _names(candidate):
            parts = [p for p in re.split(r"[^a-z0-9+#]+", word.lower()) if p]
            if word.lower() in known_words | term_words or all(p in known_words | term_words for p in parts):
                continue
            plain = word.lower() in _PLAIN or (word.istitle() and word.lower().endswith(("ed", "ing", "ly")))
            if word == "I" or (starts and plain) or (word.islower() and word in _PLAIN):
                continue
            if not any(word.lower() in fold(o) for o in out):
                out.append(word)

        words = _words(candidate)
        for group in _CLAIMS:
            if (claimed := words & group) and not known_words & group:
                out += sorted(claimed)
        return list(dict.fromkeys(out))


JUDGE = (
    "You check a text against what a person said about themselves. Compare every statement in `text` with "
    "`sources`. A statement is supported only when the sources say it or it follows directly from them; a "
    'stronger claim, a new detail or a guess is not. Answer {"supported": true|false, "unsupported": ["…"]}.'
)


async def write_locked(
    model: ChatModel,
    produce: Callable[[list[str]], Awaitable[str]],
    *,
    facts: list[dict[str, Any]],
    sources: Sequence[str],
) -> str:
    """The text ``produce`` writes, once both tiers accept it. It gets one second try, told what was wrong."""
    validator, refused = FactLockValidator(), list[str]()
    said = [*(f"{f.get('value', '')} {f.get('context', '')}".strip() for f in facts), *sources]
    for _ in range(2):
        text = (await produce(refused)).strip()
        if not text:
            refused = ["the text is empty"]
            continue
        checked = validator.validate(text, facts, sources)
        if checked.is_valid:
            verdict = await ask(model, "fact_check", JUDGE, {"text": text, "sources": said})
            if verdict.get("supported") is True and verdict.get("unsupported") == []:
                return text
            raw = verdict.get("unsupported")
            refused = [str(item) for item in raw] if isinstance(raw, list) and raw else [text]
        else:
            refused = checked.unsupported_entities
    raise FactLockFailed(refused)
