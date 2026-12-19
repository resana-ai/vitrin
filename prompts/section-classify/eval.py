"""Standalone CLI eval runner for section-classify task."""

import json
import re
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT_DIR / "apps" / "ai" / "src"))
sys.path.insert(0, str(ROOT_DIR / "packages" / "py-common" / "src"))


def classify_text_offline(text: str) -> str:
    """Heuristic offline classifier for section taxonomy."""
    t = text.lower()
    if any(k in t for k in ["engineer at", "developer at", "lead at", "worked at"]):
        return "experience"
    if any(k in t for k in ["b.sc", "m.sc", "ph.d", "university", "college", "degree"]):
        return "education"
    if any(k in t for k in ["proficient in", "skills", "technologies:", "stack:"]):
        return "skills"
    if any(k in t for k in ["created open source", "personal project", "portfolio", "built app"]):
        return "projects"
    if any(k in t for k in ["certified", "certificate", "license", "accreditation"]):
        return "certificates"
    return "experience"


def run_eval() -> int:
    golden_file = Path(__file__).parent / "golden.jsonl"
    total = 0
    passed = 0

    print("=== Running Section Classification Golden Eval ===")
    with golden_file.open("r", encoding="utf-8") as f:
        for idx, line in enumerate(f, 1):
            if not line.strip():
                continue
            total += 1
            sample = json.loads(line)
            inp = sample["input"]
            expected = sample["expected"]

            pred = classify_text_offline(inp["text"])
            if pred == expected["section"]:
                print(f"Sample {idx}: PASS (predicted '{pred}')")
                passed += 1
            else:
                print(f"Sample {idx}: FAIL (expected '{expected['section']}', got '{pred}')")

    accuracy = (passed / total) * 100 if total else 0
    print(f"\nResult: {passed}/{total} passed ({accuracy:.1f}%)")
    return 0 if passed == total else 1


if __name__ == "__main__":
    sys.exit(run_eval())
