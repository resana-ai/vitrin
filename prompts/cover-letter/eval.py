"""Standalone CLI eval runner for cover-letter task.

Asks the real model through Resana Core: set CORE_API_URL, CORE_CLIENT_ID and CORE_CLIENT_SECRET.
"""

import asyncio
import json
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT_DIR / "apps" / "ai" / "src"))
sys.path.insert(0, str(ROOT_DIR / "apps" / "api" / "src"))
sys.path.insert(0, str(ROOT_DIR / "packages" / "py-common" / "src"))

from vitrin_ai.pipeline.cover_letter import CoverLetterGenerator
from vitrin_api.ai_model import CoreChat


async def run_eval() -> int:
    golden_file = Path(__file__).parent / "golden.jsonl"
    total = 0
    passed = 0

    print("=== Running Fact-Grounded Cover Letter Golden Eval ===")
    with golden_file.open("r", encoding="utf-8") as f:
        for idx, line in enumerate(f, 1):
            if not line.strip():
                continue
            total += 1
            sample = json.loads(line)
            inp = sample["input"]
            expected = sample["expected"]

            gen = CoverLetterGenerator()
            res = await gen.generate(
                candidate_name=inp["candidate_name"],
                job_title=inp["job_title"],
                company_name=inp["company_name"],
                requirements=inp["requirements"],
                coverage={"have": [r["name"] for r in inp["requirements"]]},
                confirmed_facts=inp["facts"],
                model=CoreChat(),
            )

            missing = [c for c in expected["must_contain"] if c not in res.content]
            forbidden_found = [f for f in expected.get("forbidden", []) if f in res.content]

            if not missing and not forbidden_found:
                print(f"Sample {idx}: PASS (proven facts respected, no placeholders)")
                passed += 1
            else:
                print(
                    f"Sample {idx}: FAIL (missing: {missing}, forbidden: {forbidden_found})"
                )

    accuracy = (passed / total) * 100 if total else 0
    print(f"\nResult: {passed}/{total} passed ({accuracy:.1f}%)")
    return 0 if passed == total else 1


if __name__ == "__main__":
    sys.exit(asyncio.run(run_eval()))
