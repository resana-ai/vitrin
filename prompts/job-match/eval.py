"""Standalone CLI eval runner for job-match task."""

import json
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT_DIR / "apps" / "ai" / "src"))
sys.path.insert(0, str(ROOT_DIR / "packages" / "py-common" / "src"))

from vitrin_ai.pipeline.job_matcher import JobMatcher


def run_eval() -> int:
    golden_file = Path(__file__).parent / "golden.jsonl"
    total = 0
    passed = 0

    print("=== Running Job Match Requirement Extraction Golden Eval ===")
    with golden_file.open("r", encoding="utf-8") as f:
        for idx, line in enumerate(f, 1):
            if not line.strip():
                continue
            total += 1
            sample = json.loads(line)
            inp = sample["input"]
            expected = sample["expected"]

            matcher = JobMatcher()
            reqs = matcher.extract_requirements(inp["job_text"])
            extracted_names = {r["name"].lower() for r in reqs}

            missing = [
                s for s in expected["must_contain_skills"] if s.lower() not in extracted_names
            ]
            if not missing:
                print(f"Sample {idx}: PASS (all target skills extracted)")
                passed += 1
            else:
                print(f"Sample {idx}: FAIL (missing skills: {missing}, extracted: {extracted_names})")

    accuracy = (passed / total) * 100 if total else 0
    print(f"\nResult: {passed}/{total} passed ({accuracy:.1f}%)")
    return 0 if passed == total else 1


if __name__ == "__main__":
    sys.exit(run_eval())
