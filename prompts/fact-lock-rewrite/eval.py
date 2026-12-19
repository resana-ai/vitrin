"""Standalone CLI eval runner for fact-lock-rewrite task.

Asks the real model through Resana Core: set CORE_API_URL, CORE_CLIENT_ID and CORE_CLIENT_SECRET.
"""

import asyncio
import json
import sys
from pathlib import Path

# Add project root to sys.path
ROOT_DIR = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT_DIR / "apps" / "ai" / "src"))
sys.path.insert(0, str(ROOT_DIR / "apps" / "api" / "src"))
sys.path.insert(0, str(ROOT_DIR / "packages" / "py-common" / "src"))

from vitrin_ai.fact_lock.validator import FactLockValidator
from vitrin_ai.pipeline.rewriter import BulletRewriter
from vitrin_api.ai_model import CoreChat


async def run_eval() -> int:
    golden_file = Path(__file__).parent / "golden.jsonl"
    validator = FactLockValidator()
    rewriter = BulletRewriter()

    total = 0
    passed = 0

    print("=== Running Fact-Lock Rewriter Golden Eval ===")
    with golden_file.open("r", encoding="utf-8") as f:
        for idx, line in enumerate(f, 1):
            if not line.strip():
                continue
            total += 1
            sample = json.loads(line)
            inp = sample["input"]
            expected = sample["expected"]

            result = await rewriter.rewrite(
                bullet_text=inp["bullet_text"],
                facts=inp["facts"],
                model=CoreChat(),
            )

            if expected.get("needs_clarification"):
                if result.needs_user_clarification:
                    print(f"Sample {idx}: PASS (clarification triggered as expected)")
                    passed += 1
                else:
                    print(f"Sample {idx}: FAIL (expected clarification question)")
            else:
                val = validator.validate(result.rewritten_text, inp["facts"], [inp["bullet_text"]])
                if val.is_valid:
                    print(f"Sample {idx}: PASS (zero unsupported entities)")
                    passed += 1
                else:
                    print(f"Sample {idx}: FAIL (unsupported entities: {val.unsupported_entities})")

    accuracy = (passed / total) * 100 if total else 0
    print(f"\nResult: {passed}/{total} passed ({accuracy:.1f}%)")
    return 0 if passed == total else 1


if __name__ == "__main__":
    sys.exit(asyncio.run(run_eval()))
