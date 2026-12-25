"""The golden samples through the pipelines with a scripted model: what they send, keep and refuse.

How well a real model does on the same samples is measured by ``prompts/*/eval.py`` through Resana Core.
"""

import json
from pathlib import Path

import pytest
from model_double import ScriptedModel
from vitrin_ai.fact_lock.validator import FactLockValidator
from vitrin_ai.llm import FactLockFailed
from vitrin_ai.pipeline.cover_letter import CoverLetterGenerator
from vitrin_ai.pipeline.job_matcher import JobMatcher
from vitrin_ai.pipeline.rewriter import BulletRewriter
from vitrin_ai.pipeline.translator import BilingualTranslator

PROMPTS_DIR = Path(__file__).resolve().parent.parent.parent.parent.parent / "prompts"


async def test_golden_eval_fact_lock_rewrite():
    """Verify fact-lock-rewrite against prompts/fact-lock-rewrite/golden.jsonl."""
    golden_path = PROMPTS_DIR / "fact-lock-rewrite" / "golden.jsonl"
    assert golden_path.exists(), "Missing prompts/fact-lock-rewrite/golden.jsonl"

    validator = FactLockValidator()
    rewriter = BulletRewriter()

    with golden_path.open("r", encoding="utf-8") as f:
        for line in f:
            if not line.strip():
                continue
            sample = json.loads(line)
            inp = sample["input"]
            expected = sample["expected"]

            # a careful model that keeps the bullet, and a careless one that adds a result nobody gave
            careful = ScriptedModel(rewrite={"rewritten_text": inp["bullet_text"]})
            result = await rewriter.rewrite(inp["bullet_text"], inp["facts"], careful)
            if expected.get("needs_clarification"):
                assert careful.asked == []
                assert result.needs_user_clarification is True
                assert result.clarification_question is not None
            else:
                validation = validator.validate(result.rewritten_text, inp["facts"], [inp["bullet_text"]])
                assert validation.is_valid is True, f"Unsupported entities: {validation.unsupported_entities}"
                careless = ScriptedModel(rewrite={"rewritten_text": inp["bullet_text"] + " Saved 73% with Terraform."})
                with pytest.raises(FactLockFailed) as refused:
                    await rewriter.rewrite(inp["bullet_text"], inp["facts"], careless)
                assert {"73%", "Terraform"} <= set(refused.value.unsupported)


async def test_golden_eval_bilingual_translation():
    """Verify bilingual translation against prompts/translation/golden.jsonl."""
    golden_path = PROMPTS_DIR / "translation" / "golden.jsonl"
    assert golden_path.exists(), "Missing prompts/translation/golden.jsonl"

    with golden_path.open("r", encoding="utf-8") as f:
        for line in f:
            if not line.strip():
                continue
            sample = json.loads(line)
            inp = sample["input"]
            expected = sample["expected"]

            translator = BilingualTranslator(default_glossary=inp.get("glossary", []))
            model = ScriptedModel(translate=lambda data: {"translated_text": " / ".join(data["glossary"].values())})
            res = await translator.translate(
                text=inp["text"],
                source_lang=inp["source_lang"],
                target_lang=inp["target_lang"],
                model=model,
            )
            for must_term in expected["must_contain"]:
                assert must_term in res.translated_text


def test_golden_eval_job_matcher():
    """Verify job requirement extraction against prompts/job-match/golden.jsonl."""
    golden_path = PROMPTS_DIR / "job-match" / "golden.jsonl"
    assert golden_path.exists(), "Missing prompts/job-match/golden.jsonl"

    matcher = JobMatcher()
    with golden_path.open("r", encoding="utf-8") as f:
        for line in f:
            if not line.strip():
                continue
            sample = json.loads(line)
            inp = sample["input"]
            expected = sample["expected"]

            reqs = matcher.extract_requirements(inp["job_text"])
            names = {r["name"].lower() for r in reqs}
            for skill in expected["must_contain_skills"]:
                assert skill.lower() in names, f"Skill {skill} missing from {names}"


async def test_golden_eval_cover_letter():
    """Verify cover letter generator against prompts/cover-letter/golden.jsonl."""
    golden_path = PROMPTS_DIR / "cover-letter" / "golden.jsonl"
    assert golden_path.exists(), "Missing prompts/cover-letter/golden.jsonl"

    generator = CoverLetterGenerator()
    with golden_path.open("r", encoding="utf-8") as f:
        for line in f:
            if not line.strip():
                continue
            sample = json.loads(line)
            inp = sample["input"]
            expected = sample["expected"]

            model = ScriptedModel(
                cover_letter=lambda data: {
                    "content": f"Dear {data['company']} team,\n\nI apply for {data['job_title']}. {data['facts'][0]['value']}."
                }
            )
            res = await generator.generate(
                candidate_name=inp["candidate_name"],
                job_title=inp["job_title"],
                company_name=inp["company_name"],
                requirements=inp["requirements"],
                coverage={"have": [r["name"] for r in inp["requirements"]]},
                confirmed_facts=inp["facts"],
                model=model,
            )
            for must in expected["must_contain"]:
                assert must in res.content
            assert res.fact_refs == [inp["facts"][0]["id"]]
            # the name is added here; the model never sees it
            assert inp["candidate_name"] not in json.dumps(model.asked)
            for forbidden in expected.get("forbidden", []):
                assert forbidden not in res.content
