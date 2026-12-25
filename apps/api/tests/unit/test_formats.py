"""What other tools read: JSON Resume and LaTeX source."""

import json

from vitrin_api.render import formats
from vitrin_api.render.design import Design

CONTENT = {
    "basics": {
        "full_name": {"fa": "سارا احمدی", "en": "Sara"},
        "contacts": {"email": "a_b@example.com", "links": [{"label": "", "url": "https://example.com/a_b#c"}]},
    },
    "experience": [{"position": {"en": r"R&D 100% \\input{/etc/passwd} $x$ {"}, "company": {"en": "A_B"}}],
}


def test_nothing_the_person_wrote_is_a_command_to_latex() -> None:
    source = formats.latex(CONTENT, "en", Design())
    assert r"\input" not in source
    assert r"R\&D 100\%" in source
    assert r"\{/etc/passwd\}" in source
    assert source.count(r"\begin{document}") == source.count(r"\end{document}") == 1


def test_persian_source_asks_for_persian_setting() -> None:
    source = formats.latex(CONTENT, "fa", Design())
    assert "xepersian" in source
    assert "سارا احمدی" in source
    assert r"\lr{a\_b@example.com}" in source


def test_json_resume_uses_its_own_names_and_has_no_empty_fields() -> None:
    made = json.loads(formats.json_resume(CONTENT, "en"))
    assert made["basics"]["name"] == "Sara"
    assert made["work"][0]["name"] == "A_B"
    assert "education" not in made


def test_what_a_file_says_beyond_the_format_is_named() -> None:
    given = {"basics": {"name": "Sara", "profiles": [{"network": "X", "url": "javascript:alert(1)"}]}, "interests": [1]}
    kind, title, content, left_out = formats.read(json.dumps(given).encode())
    assert (kind, title, left_out) == ("json_resume", "Sara", ["interests"])
    assert content["basics"]["contacts"]["links"] == []


def test_latex_links_encode_non_ascii_and_never_embed_raw_tex_commands() -> None:
    content = {
        "basics": {
            "contacts": {
                "links": [
                    {"url": r"https://example.com/آ}\input{file}"},
                    {"url": "javascript:alert(1)"},
                ],
            },
        },
        "projects": [{"name": {"en": "Web"}, "url": "https://example.com/a?x=1&y=2#work"}],
    }
    source = formats.latex(content, "en", Design())
    assert r"\href{https://example.com/\%D8\%A2\%7D\%5Cinput\%7Bfile\%7D}" in source
    assert r"\href{https://example.com/a?x=1\&y=2\#work}" in source
    assert r"\input" not in source
    assert "javascript:" not in source


def test_persian_source_keeps_untranslated_english_lines_left_to_right() -> None:
    source = formats.latex(
        {"experience": [{"position": {"en": "Senior engineer"}, "company": {"fa": "نمونه"}}]},
        "fa", Design(),
    )
    assert r"\lr{Senior engineer}" in source
    assert r"\lr{نمونه}" not in source
