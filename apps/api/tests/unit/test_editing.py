"""Changes to a résumé by an agent: exact about what stands there, and silent about contact details."""

import copy
from typing import Any

import pytest
from api_doubles import CONTENT
from vitrin_api.mcp.editing import Change, EditError, Step, arrange, for_agent, put, restyle


@pytest.fixture
def content() -> dict[str, Any]:
    return copy.deepcopy(CONTENT)


def test_a_text_is_changed_only_when_the_old_one_is_known(content: dict[str, Any]) -> None:
    place = "/basics/headline/en"
    for wrong in (None, "Senior Backend Engineer"):
        with pytest.raises(EditError, match="says «Backend Engineer»"):
            put(content, Change(place=place, now=wrong, new="Platform Engineer"))
    said = put(content, Change(place=place, now=" Backend  Engineer", new="Platform Engineer"))
    assert "«Backend Engineer» → «Platform Engineer»" in said
    assert content["basics"]["headline"] == {"fa": "مهندس بک‌اند", "en": "Platform Engineer"}


def test_new_lines_and_entries(content: dict[str, Any]) -> None:
    put(content, Change(place="/experience/0/highlights/-", new="سرویس پرداخت را ساختم"))
    assert content["experience"][0]["highlights"][-1] == {"text": {"fa": "سرویس پرداخت را ساختم"}}
    entry = {"title": {"en": "Best talk"}, "date": "2024", "hidden": True, "fact_refs": ["x"]}
    said = put(content, Change(place="/awards/-", new=entry))
    assert content["awards"] == [{"title": {"en": "Best talk"}, "date": "2024"}]
    assert "Best talk" in said
    put(content, Change(place="/skills/-", new="Go"))
    assert content["skills"][-1] == {"name": {"en": "Go"}}
    put(content, Change(place="/design/titles/skills/fa", new="توانایی‌ها"))
    assert content["design"]["titles"] == {"skills": {"fa": "توانایی‌ها"}}


@pytest.mark.parametrize(
    ("place", "new"),
    [
        ("/design/template/x", "bold"),
        ("/schema_version/x", "1"),
        ("/basics/photo", "x"),
        ("/experience/0", {"company": "X"}),
        ("/experience/7/company/en", "X"),
        ("/experience/0/company", "X"),
        ("/experience/0/start_date/en", "X"),
        ("/experience/-", "X"),
        ("/experience/0/highlights/0/hidden", True),
        ("/experience/0/highlights/0/fact_refs", "x"),
        ("/basics/summary/fa", ""),
    ],
)
def test_what_is_not_one_text_is_refused(content: dict[str, Any], place: str, new: Any) -> None:
    before = copy.deepcopy(content)
    with pytest.raises(EditError):
        put(content, Change(place=place, new=new))
    assert content["experience"] == before["experience"]


def test_contact_details_are_never_told(content: dict[str, Any]) -> None:
    content["references"] = [{"name": "Reza", "phone": "+982100000000"}]
    shown = str(for_agent(content))
    assert "+98" not in shown
    assert "Tehran" in shown
    said = put(content, Change(place="/basics/contacts/phone", new="+989121111111"))
    assert "+989120000000" not in said
    assert "in place of the one that is saved" in said
    with pytest.raises(EditError) as refused:
        arrange(content, Step(place="/references/0", action="hide", words="nobody"))
    assert "+98" not in str(refused.value)


def test_order_and_visibility_bring_no_new_words(content: dict[str, Any]) -> None:
    lines = content["experience"][0]["highlights"]
    with pytest.raises(EditError, match="Answered support"):
        arrange(content, Step(place="/experience/0/highlights/0", action="remove", words="payment"))
    arrange(content, Step(place="/experience/0/highlights/0", action="hide", words="support tickets"))
    assert lines[0]["hidden"] is True
    arrange(content, Step(place="/experience/0/highlights/0", action="show", words="support tickets"))
    assert "hidden" not in lines[0]
    arrange(content, Step(place="/experience/0/highlights/1", action="move", words="payment", to=0))
    assert "payment" in lines[0]["text"]["en"]
    arrange(content, Step(place="/skills/0", action="remove", words="python"))
    assert [s["name"]["en"] for s in content["skills"]] == ["PostgreSQL"]
    with pytest.raises(EditError):
        arrange(content, Step(place="/basics/contacts", action="remove", words="Tehran"))
    with pytest.raises(EditError):
        arrange(content, Step(place="/skills/0", action="move", words="Postgre", to=4))


def test_a_design_keeps_what_was_chosen_before(content: dict[str, Any]) -> None:
    content["design"] = {"template": "swiss", "titles": {"skills": {"en": "Tools"}}}
    new = restyle(content, {"accent": "#112233"})
    assert new["design"] == {"template": "swiss", "titles": {"skills": {"en": "Tools"}}, "accent": "#112233"}
    assert new["basics"] == content["basics"]
