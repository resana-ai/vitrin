"""Standalone CLI eval runner for translation task.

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

from vitrin_ai.pipeline.translator import BilingualTranslator
from vitrin_api.ai_model import CoreChat


async def run_eval() -> int:
    golden_file = Path(__file__).parent / "golden.jsonl"
    total = 0
    passed = 0

    print("=== Running Bilingual Translation Golden Eval ===")
    with golden_file.open("r", encoding="utf-8") as f:
        for idx, line in enumerate(f, 1):
            if not line.strip():
                continue
            total += 1
            sample = json.loads(line)
            inp = sample["input"]
            expected = sample["expected"]

            translator = BilingualTranslator(default_glossary=inp.get("glossary", []))
            res = await translator.translate(
                text=inp["text"],
                source_lang=inp["source_lang"],
                target_lang=inp["target_lang"],
                model=CoreChat(),
            )

            missing = [term for term in expected["must_contain"] if term not in res.translated_text]
            if not missing:
                print(f"Sample {idx}: PASS (all glossary terms preserved)")
                passed += 1
            else:
                print(f"Sample {idx}: FAIL (missing required glossary terms: {missing})")

    accuracy = (passed / total) * 100 if total else 0
    print(f"\nResult: {passed}/{total} passed ({accuracy:.1f}%)")
    return 0 if passed == total else 1


if __name__ == "__main__":
    sys.exit(asyncio.run(run_eval()))
