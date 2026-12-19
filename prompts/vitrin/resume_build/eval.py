"""Standalone CLI eval runner for vitrin resume_build task (SAI-05).

Asks the real model through Resana Core: set CORE_API_URL, CORE_CLIENT_ID and CORE_CLIENT_SECRET.
"""

import asyncio
import json
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent.parent.parent
sys.path.insert(0, str(ROOT_DIR / "apps" / "ai" / "src"))
sys.path.insert(0, str(ROOT_DIR / "apps" / "api" / "src"))
sys.path.insert(0, str(ROOT_DIR / "packages" / "py-common" / "src"))

from vitrin_ai.pipeline.resume_builder import ResumeBuilderPipeline
from vitrin_api.ai_model import CoreChat


async def run_eval() -> int:
    golden_file = Path(__file__).parent / "golden.jsonl"
    total = 0
    passed = 0

    print("=== Running Vitrin Fact-Locked Resume Build Golden Eval ===")
    pipeline = ResumeBuilderPipeline()

    with golden_file.open("r", encoding="utf-8") as f:
        for idx, line in enumerate(f, 1):
            if not line.strip():
                continue
            total += 1
            sample = json.loads(line)
            inp = sample["input"]
            expected = sample["expected"]

            result = await pipeline.build_from_story(
                user_story=inp["user_story"],
                model=CoreChat(),
                candidate_profile=inp.get("candidate_profile"),
                language=inp.get("language", "en"),
            )
            content_str = json.dumps(result.data, ensure_ascii=False)

            missing = [c for c in expected["must_contain"] if c not in content_str]
            forbidden_found = [f for f in expected.get("forbidden", []) if f in content_str]

            if not missing and not forbidden_found:
                print(f"Sample {idx} ({sample.get('id', 'item')}): PASS (proven facts respected, source={result.source})")
                passed += 1
            else:
                print(
                    f"Sample {idx} ({sample.get('id', 'item')}): FAIL (missing: {missing}, forbidden: {forbidden_found})"
                )

    accuracy = (passed / total) * 100 if total else 0
    print(f"\nResult: {passed}/{total} passed ({accuracy:.1f}%)")
    return 0 if passed == total else 1


if __name__ == "__main__":
    sys.exit(asyncio.run(run_eval()))
