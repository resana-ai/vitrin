"""How one résumé looks: the optional ``design`` object of its content (``resume.v1``)."""

import re
from typing import Any, Literal, get_args

from pydantic import BaseModel, ConfigDict, Field, ValidationError, field_validator

type Template = Literal[
    "classic", "modern", "compact", "columns", "timeline", "executive", "academic", "portfolio",
    "studio", "mirror", "swiss", "elegant", "newspaper", "boxed", "ribbon", "frame",
    "mosaic", "ledger", "bold", "minimal", "creative", "functional", "formal", "graduate",
]  # fmt: skip
type Font = Literal["vazirmatn", "sora"]  # both under the Open Font License, and readable in a PDF
type Paper = Literal["A4", "Letter"]

TEMPLATES: tuple[str, ...] = get_args(Template.__value__)
SECTIONS = (
    "summary",
    "experience",
    "projects",
    "education",
    "skills",
    "certificates",
    "courses",
    "awards",
    "publications",
    "volunteering",
    "languages",
    "references",
)
# what each design starts from; a person's own choice always wins
STARTS: dict[str, dict[str, Any]] = {
    "classic": {"accent": "#1f3a5f", "font": "vazirmatn", "margin": 18},
    "modern": {"accent": "#0f766e", "font": "sora", "margin": 16, "text_size": 98, "icons": True},
    "compact": {"accent": "#334155", "font": "vazirmatn", "margin": 12, "text_size": 92},
    "columns": {"accent": "#3b4a8f", "font": "vazirmatn", "margin": 13},
    "timeline": {"accent": "#c2410c", "font": "vazirmatn", "margin": 16, "icons": True},
    "executive": {"accent": "#6b4f2a", "font": "sora", "margin": 21},
    "academic": {"accent": "#7f1d1d", "font": "vazirmatn", "margin": 20},
    "portfolio": {"accent": "#7c3aed", "font": "sora", "margin": 15, "icons": True},
    "studio": {"accent": "#14323f", "font": "sora", "margin": 14, "icons": True, "levels": "bars"},
    "mirror": {"accent": "#0e7490", "font": "vazirmatn", "margin": 14, "icons": True, "levels": "dots"},
    "swiss": {"accent": "#dc2626", "font": "sora", "margin": 15},
    "elegant": {"accent": "#8a6d3b", "font": "vazirmatn", "margin": 20},
    "newspaper": {"accent": "#111111", "font": "vazirmatn", "margin": 14, "text_size": 96},
    "boxed": {"accent": "#1d4ed8", "font": "vazirmatn", "margin": 14, "icons": True},
    "ribbon": {"accent": "#9d174d", "font": "vazirmatn", "margin": 16, "icons": True},
    "frame": {"accent": "#14532d", "font": "vazirmatn", "margin": 19},
    "mosaic": {"accent": "#4d7c0f", "font": "sora", "margin": 14, "text_size": 96, "icons": True, "levels": "dots"},
    "ledger": {"accent": "#1e3a5f", "font": "vazirmatn", "margin": 14, "text_size": 95},
    "bold": {"accent": "#facc15", "font": "sora", "margin": 15},
    "minimal": {"accent": "#4b5563", "font": "sora", "margin": 24},
    "creative": {"accent": "#f97316", "font": "sora", "margin": 15, "icons": True, "levels": "dots"},
    "functional": {"accent": "#0369a1", "font": "vazirmatn", "margin": 16, "icons": True, "levels": "bars"},
    "formal": {"accent": "#334155", "font": "vazirmatn", "margin": 15},
    "graduate": {"accent": "#7e22ce", "font": "vazirmatn", "margin": 16, "icons": True},
}
ORDERS: dict[str, tuple[str, ...]] = {
    "executive": ("summary", "skills", "experience", "education"),
    "academic": ("summary", "education", "publications", "awards", "experience", "projects", "courses"),
    "portfolio": ("summary", "projects", "skills", "experience"),
    "creative": ("summary", "skills", "projects", "experience"),
    "functional": ("summary", "skills", "projects", "certificates", "experience", "education"),
    "graduate": ("summary", "education", "projects", "courses", "skills", "certificates", "volunteering", "experience"),
}
_SECTION = re.compile(r"[a-z]+|custom:[A-Za-z0-9_-]{1,64}")


class Title(BaseModel):
    model_config = ConfigDict(extra="forbid")

    fa: str = Field(default="", max_length=60)
    en: str = Field(default="", max_length=60)


class Design(BaseModel):
    """Every field may be left out; ``of`` fills it from the chosen template."""

    model_config = ConfigDict(extra="forbid")

    template: Template = "classic"
    accent: str = Field(default="#1f3a5f", pattern=r"^#[0-9a-fA-F]{6}$")
    font: Font = "vazirmatn"
    text_size: int = Field(default=100, ge=80, le=120)
    spacing: int = Field(default=100, ge=60, le=140)
    margin: int = Field(default=18, ge=8, le=28)
    paper: Paper = "A4"
    photo: bool = False
    photo_shape: Literal["round", "square"] = "round"
    qr: bool = False
    icons: bool = False
    levels: Literal["words", "dots", "bars"] = "words"  # how a level the person chose to show is drawn
    page_numbers: bool = True
    order: list[str] = Field(default_factory=list, max_length=40)
    hidden: list[str] = Field(default_factory=list, max_length=40)
    titles: dict[str, Title] = Field(default_factory=dict, max_length=40)

    @field_validator("order", "hidden", "titles")
    @classmethod
    def _known(cls, value: Any) -> Any:
        if any(not _SECTION.fullmatch(name) or (":" not in name and name not in SECTIONS) for name in value):
            raise ValueError("unknown section")
        return value

    @classmethod
    def of(cls, stored: Any) -> "Design":
        """The stored choice over the defaults of its template. Raises ``ValidationError``."""
        given = stored if isinstance(stored, dict) else {}
        start = STARTS.get(str(given.get("template") or "classic"), {})
        return cls.model_validate({**start, **given})

    @classmethod
    def lenient(cls, stored: Any) -> "Design":
        """For rendering what is already stored: a broken design never stops a résumé from being read."""
        try:
            return cls.of(stored)
        except ValidationError:
            return cls.of({})

    def arranged(self, present: list[str]) -> list[str]:
        """The sections to print, in the person's order, then the template's, then the usual one."""
        ranked = [*self.order, *ORDERS.get(self.template, ()), *SECTIONS]
        rank = {name: index for index, name in reversed(list(enumerate(ranked)))}
        shown = [name for name in present if name not in self.hidden]
        return sorted(shown, key=lambda name: rank.get(name, len(ranked)))


def without_hidden_lines(content: dict[str, Any]) -> dict[str, Any]:
    """Entries and lines marked ``hidden`` stay in the résumé but are not printed and never leave the account."""

    def kept(rows: Any) -> Any:
        if not isinstance(rows, list):
            return rows
        shown = []
        for row in rows:
            if isinstance(row, dict):
                if row.get("hidden") is True:
                    continue
                if isinstance(row.get("highlights"), list):
                    row = {**row, "highlights": [h for h in row["highlights"] if not (isinstance(h, dict) and h.get("hidden") is True)]}
            shown.append(row)
        return shown

    out = {key: kept(value) for key, value in content.items()}
    if isinstance(content.get("custom"), list):
        out["custom"] = [{**part, "items": kept(part.get("items"))} for part in content["custom"] if isinstance(part, dict)]
    return out


def without_hidden(content: dict[str, Any]) -> dict[str, Any]:
    """What may leave the account: what the person took off the page is not sent along unseen."""
    content = without_hidden_lines(content)
    hidden = set(Design.lenient(content.get("design")).hidden)
    if not hidden:
        return content
    shown = {key: value for key, value in content.items() if key not in hidden}
    if "summary" in hidden and isinstance(content.get("basics"), dict):
        shown["basics"] = {key: value for key, value in content["basics"].items() if key != "summary"}
    if own := [part for part in content.get("custom") or [] if f"custom:{part.get('id')}" not in hidden]:
        shown["custom"] = own
    else:
        shown.pop("custom", None)
    return shown


SMALLEST = {"fa": 94, "en": 97}  # of the text size: about 9 points, the least that reads well on paper


def tighter(design: Design, language: str) -> list[Design]:
    """The same design set closer and closer, spacing first and the text last."""
    text = min(design.text_size, SMALLEST["en" if language == "en" else "fa"])
    narrow = min(design.margin, 11)
    steps: list[Design] = []
    for share in (0.2, 0.4, 0.6, 0.8, 1.0):
        spacing = round(design.spacing + (min(design.spacing, 60) - design.spacing) * share)
        margin = round(design.margin + (narrow - design.margin) * max(0.0, share - 0.2) / 0.8)
        size = round(design.text_size + (text - design.text_size) * max(0.0, share - 0.4) / 0.6)
        step = design.model_copy(update={"spacing": spacing, "margin": margin, "text_size": size})
        if step != (steps[-1] if steps else design):
            steps.append(step)
    return steps


def _rgb(color: str) -> tuple[int, int, int]:
    return int(color[1:3], 16), int(color[3:5], 16), int(color[5:7], 16)


def tint(color: str, share: float) -> str:
    """``color`` mixed with white; ``share`` is how much of the colour stays."""
    return "#" + "".join(f"{round(255 - (255 - part) * share):02x}" for part in _rgb(color))


def luminance(color: str) -> float:
    parts = [p / 255 for p in _rgb(color)]
    linear = [p / 12.92 if p <= 0.03928 else ((p + 0.055) / 1.055) ** 2.4 for p in parts]
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]


def readable(color: str) -> str:
    """The accent as text on white or a light tint, darkened until it can be read."""
    while 1.05 / (luminance(color) + 0.05) < 5.4:
        color = "#" + "".join(f"{int(part * 0.9):02x}" for part in _rgb(color))
    return color


def ink_on(color: str) -> str:
    """Black or white, whichever is easier to read on the accent."""
    light = luminance(color)
    return "#ffffff" if 1.05 / (light + 0.05) >= (light + 0.05) / 0.05 else "#111111"
