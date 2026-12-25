import pytest
from model_double import ScriptedModel
from vitrin_ai.fact_lock.validator import FactLockValidator
from vitrin_ai.llm import AIUnavailable, FactLockFailed
from vitrin_ai.pipeline.ats_checker import ATSChecker
from vitrin_ai.pipeline.resume_builder import ResumeBuilderPipeline
from vitrin_ai.pipeline.rewriter import BulletRewriter


def test_ats_checker_scoring():
    checker = ATSChecker()
    # Resume with basic contacts and valid dates
    complete_resume = {
        "basics": {
            "full_name": {"fa": "علی رضایی", "en": "Ali Rezaei"},
            "headline": {"fa": "مهندس نرم‌افزار", "en": "Software Engineer"},
            "contacts": {
                "email": "ali@example.com",
                "phone": "+989123456789",
            },
        },
        "experience": [
            {
                "company": {"en": "Acme Corp"},
                "position": {"en": "Backend Engineer"},
                "start_date": "2021-01-01",
                "end_date": "2023-05-01",
                "highlights": [{"text": {"en": "Built high-throughput services"}}],
            }
        ],
        "skills": [{"name": {"en": "Python"}}],
    }

    result = checker.evaluate(complete_resume)
    assert 0 <= result["score"] <= 100
    assert "contact_completeness" in result["category_scores"]
    assert "date_formatting" in result["category_scores"]
    assert "headings_and_structure" in result["category_scores"]
    assert result["score"] >= 80

    # Resume missing email/phone and with invalid date
    incomplete_resume = {
        "basics": {
            "full_name": {"en": "John Doe"},
            "contacts": {},
        },
        "experience": [
            {
                "company": {"en": "Unknown"},
                "start_date": "summer 2020",  # Non-standard format
            }
        ],
    }
    bad_result = checker.evaluate(incomplete_resume)
    assert bad_result["score"] < result["score"]
    assert any(f["type"] == "missing_contact" for f in bad_result["findings"])
    assert any(f["type"] == "invalid_date_format" for f in bad_result["findings"])


def test_fact_lock_entity_validator_preserves_confirmed_facts():
    validator = FactLockValidator()
    confirmed_facts = [
        {"type": "metric", "value": "30%", "context": "Reduced API latency"},
        {"type": "skill", "value": "Python", "context": "Used in backend"},
        {"type": "employment", "value": "Tech Corp", "context": "Senior Engineer"},
    ]

    # Valid rewrite using only confirmed facts
    valid_bullet = "Reduced API latency by 30% using Python at Tech Corp."
    res = validator.validate(candidate_text=valid_bullet, source_facts=confirmed_facts)
    assert res.is_valid is True
    assert len(res.unsupported_entities) == 0
    assert res.question_prompt is None


def test_fact_lock_flags_unsupported_metrics_and_prompts_user():
    validator = FactLockValidator()
    confirmed_facts = [
        {"type": "metric", "value": "15%", "context": "Optimized database query times"},
        {"type": "skill", "value": "PostgreSQL", "context": "Database optimization"},
    ]

    # Rewrite invents "50%" and "$100,000" which are nowhere in confirmed facts
    hallucinated_bullet = (
        "Optimized database query times by 50% and saved company $100,000 using PostgreSQL."
    )
    res = validator.validate(candidate_text=hallucinated_bullet, source_facts=confirmed_facts)

    assert res.is_valid is False
    assert any("50%" in ent or "100,000" in ent for ent in res.unsupported_entities)
    # Must prompt user rather than hallucinating
    assert res.question_prompt is not None
    assert "50%" in res.question_prompt or "100,000" in res.question_prompt


OWN_WORDS = "Built payment services with Python for 3 teams at Example Pay in 2021"


@pytest.mark.parametrize(
    ("text", "invented"),
    [
        ("Built payment services with Python and Kubernetes", "Kubernetes"),
        ("Built payment services with Python for 30 teams", "30"),
        ("Led payment services with Python", "led"),
        ("Doubled the speed of payment services", "doubled"),
        ("Built payment services with Python at Google", "Google"),
        ("ساخت سرویس پرداخت با کوبرنتیز", "Kubernetes"),
        ("سرعت سرویس پرداخت را ۴۰ درصد بهتر کرد", "40"),
        ("مدیریت سرویس پرداخت", "مدیریت"),
        ("An expert in payment services", "expert"),
    ],
)
def test_what_the_person_never_said_is_refused(text: str, invented: str):
    result = FactLockValidator().validate(text, [], [OWN_WORDS])
    assert not result.is_valid
    assert any(invented.lower() in entity.lower() for entity in result.unsupported_entities), result


@pytest.mark.parametrize(
    "text",
    [
        "Built Python payment services for 3 teams",
        "Built payment services for three teams at Example Pay",
        "ساخت سرویس‌های پرداخت با پایتون برای ۳ تیم",
    ],
)
def test_the_same_facts_in_other_words_pass(text: str):
    result = FactLockValidator().validate(text, [], [OWN_WORDS])
    assert result.is_valid, result


async def test_the_second_tier_refuses_what_only_a_reader_can_see():
    model = ScriptedModel(
        rewrite={"rewritten_text": "Built the payment services every bank relies on"},
        fact_check={"supported": False, "unsupported": ["every bank relies on"]},
    )
    with pytest.raises(FactLockFailed) as refused:
        await BulletRewriter().rewrite(OWN_WORDS, [], model)
    assert refused.value.unsupported == ["every bank relies on"]
    assert model.said("rewrite")[1]["avoid"] == ["every bank relies on"]


@pytest.mark.parametrize("verdict", [{}, {"supported": "true"}, {"supported": None}])
async def test_an_unclear_verdict_is_a_no(verdict: dict[str, object]):
    model = ScriptedModel(rewrite={"rewritten_text": OWN_WORDS}, fact_check=verdict)
    with pytest.raises(FactLockFailed):
        await BulletRewriter().rewrite(OWN_WORDS, [], model)


async def test_without_a_model_nothing_is_made_up():
    with pytest.raises(AIUnavailable):
        await BulletRewriter().rewrite(OWN_WORDS, [], ScriptedModel())


async def test_a_draft_from_a_story_drops_what_the_story_does_not_say():
    story = "My name is Sara Ahmadi. I worked at Example Pay from 2021 as a Backend Engineer, with Python."
    model = ScriptedModel(
        structure={
            "full_name": "Sara Ahmadi",
            "headline": "Principal Engineer",
            "summary": "",
            "experience": [
                {
                    "company": "Example Pay",
                    "position": "Backend Engineer",
                    "start_date": "2021",
                    "end_date": "2024",
                    "highlights": ["Worked with Python", "Cut costs by 40%"],
                },
                {"company": "Google", "position": "Engineer"},
            ],
            "skills": ["Python", "Kubernetes"],
        }
    )
    result = await ResumeBuilderPipeline().build_from_story(story, model, None, "en")
    job = result.data["experience"][0]
    assert [e["company"] for e in result.data["experience"] if e.get("company")] == [{"en": "Example Pay"}]
    assert job["highlights"] == [{"text": {"en": "Worked with Python"}}]
    assert "end_date" not in job
    assert result.data["skills"] == [{"name": {"en": "Python"}}]
    assert "headline" not in result.data["basics"]
    assert {"Principal Engineer", "2024", "Cut costs by 40%", "Google", "Kubernetes"} <= set(result.removed)


@pytest.mark.parametrize("verdict", [
    {"supported": True, "unsupported": ["work history"]},
    {"supported": True, "unsupported": "unknown"},
    {"supported": True},
])
async def test_conflicting_judgment_never_passes(verdict):
    text = "Handled customer inquiries."
    model = ScriptedModel(
        rewrite={"rewritten_text": text},
        structure={"summary": text},
        fact_check=verdict,
    )
    with pytest.raises(FactLockFailed):
        await BulletRewriter().rewrite(text, [], model)
    with pytest.raises(FactLockFailed):
        await ResumeBuilderPipeline().extract(text, model)
    assert len(model.said("fact_check")) == 4


async def test_rewrite_links_context_and_equivalent_metric_to_their_facts():
    text = "Handled 20% of support tickets using Python."
    facts = [
        {"id":"number","type":"metric","value":"Ticket volume","context":"۲۰ درصد"},
        {"id":"skill","type":"skill","value":"Tools","context":"Python and PostgreSQL"},
        {"id":"other","type":"award","value":"Design prize"},
    ]
    outcome = await BulletRewriter().rewrite(
        "Handled support tickets.",facts,ScriptedModel(rewrite={"rewritten_text":text})
    )
    assert outcome.fact_refs == ["number","skill"]
