"""Résumé content rules: schema, empty document and JSON Patch."""

from typing import Any

import pytest
from py_common.errors import APIException
from py_common.schemas.resume_v1 import ResumeContentV1
from vitrin_api.services.resume_service import apply_json_patch, check_content, default_empty_resume


def test_resume_v1_validation() -> None:
    valid_payload = {
        "schema_version": "resume.v1",
        "basics": {
            "full_name": {"fa": "علی رضایی", "en": "Ali Rezaei"},
            "headline": {"fa": "توسعه‌دهنده پایتون", "en": "Python Developer"},
            "summary": {"fa": "توسعه‌دهنده ارشد بک‌اند", "en": "Senior Backend Developer"},
            "contacts": {
                "email": "ali@example.com",
            },
        },
        "experience": [],
        "education": [],
        "skills": [],
    }

    model = ResumeContentV1.model_validate(valid_payload)
    assert model.basics.full_name.fa == "علی رضایی"
    assert model.basics.contacts.email == "ali@example.com"


def test_default_empty_resume_invents_nothing() -> None:
    resume = default_empty_resume()
    assert resume["schema_version"] == "resume.v1"
    assert resume["basics"]["contacts"] == {}
    assert resume["basics"]["full_name"] == {"fa": "", "en": ""}


def test_apply_json_patch_operations() -> None:
    doc = {
        "basics": {"full_name": "Initial Name"},
        "skills": [{"name": "Java"}],
    }
    patches: list[dict[str, Any]] = [
        {"op": "replace", "path": "/basics/full_name", "value": "Updated Name"},
        {"op": "add", "path": "/skills/1", "value": {"name": "Python"}},
        {"op": "remove", "path": "/skills/0"},
    ]
    res = apply_json_patch(doc, patches)
    assert res["basics"]["full_name"] == "Updated Name"
    assert len(res["skills"]) == 1
    assert res["skills"][0]["name"] == "Python"
    assert doc["skills"] == [{"name": "Java"}]


@pytest.mark.parametrize(
    "patch",
    [
        {"op": "replace", "path": "/nothing/here", "value": 1},
        {"op": "remove", "path": "/skills/7"},
        {"op": "add", "path": "/skills/9", "value": {}},
        {"op": "test", "path": "/skills/0/name", "value": "Go"},
        {"op": "copy", "path": "/skills/0", "from": "/basics"},
        {"op": "add", "path": "skills/0", "value": {}},
    ],
)
def test_a_bad_patch_is_refused_whole(patch: dict[str, Any]) -> None:
    with pytest.raises(APIException):
        apply_json_patch({"basics": {}, "skills": [{"name": "Java"}]}, [patch])


@pytest.mark.parametrize(
    "content", [[], {"basics": []}, {"experience": {}}, {"experience": ["x"]}, {"experience": [{"highlights": "x"}]}]
)
def test_content_of_another_shape_is_refused(content: Any) -> None:
    with pytest.raises(APIException):
        check_content(content)
