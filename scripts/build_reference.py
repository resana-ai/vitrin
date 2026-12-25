"""Write the data of the web app's reference pages: public/reference/catalog.js and feature-chapters.ts.

    uv run python scripts/build_reference.py

Reads scripts/guides.json (four texts per language: title, before you start, steps, result), the product
manifest, and the routes of the API, whose description it writes to apps/api/openapi.json. The viewer beside catalog.js is the same in every Resana product.
"""

import json
import re
from pathlib import Path

import yaml
from vitrin_api.main import app
from vitrin_api.mcp.actions import ACTIONS, BY_HAND

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "apps/web"
PUBLIC = ("id", "name", "summary", "scopes", "roles", "events", "tools", "webhook_events")
WORKFLOWS = [
    {
        "id": "vitrin_resumes",
        "agent": "resana.talent_copilot",
        "model": False,
        "guidance": True,
        "title": {"en": "List my résumés", "fa": "فهرست رزومه‌های من"},
        "inputs": [],
        "steps": ["vitrin.list_resumes"],
    },
    {
        "id": "job_search",
        "agent": "resana.talent_copilot",
        "model": False,
        "guidance": True,
        "title": {"en": "Find openings and check my résumés", "fa": "پیدا کردن شغل و مرور رزومه‌ها"},
        "inputs": ["job"],
        "steps": ["jaryan.search_jobs", "vitrin.list_resumes", "jooya.list_jooya_applications"],
    },
]


def main() -> None:
    guides = json.loads((ROOT / "scripts/guides.json").read_text(encoding="utf-8"))
    slugs = [guide["id"] for guide in guides]
    if len(set(slugs)) != len(slugs) or not all(
        re.fullmatch(r"[a-z0-9-]+", slug) for slug in slugs
    ):
        raise SystemExit("guide ids must be unique and use a-z, 0-9 and hyphens")
    for guide in guides:
        if any(len(guide[lang]) != 4 or not all(guide[lang]) for lang in ("en", "fa")):
            raise SystemExit(f"{guide['id']}: four texts are needed in each language")
    source = yaml.safe_load((ROOT / "deploy/resana/product.yaml").read_text(encoding="utf-8"))
    meta = {field: source[field] for field in PUBLIC if field in source} | {
        "workflows": WORKFLOWS,
        "handbook": guides,
    }
    declared = {a.name: a.kind for a in ACTIONS} | {k: kind for k, (kind, _) in BY_HAND.items()}
    if declared != source["tools"]:
        raise SystemExit("Vitrin tool registrations do not match the manifest.")
    doc = app.openapi()
    described = json.dumps(doc, ensure_ascii=False, indent=1) + "\n"
    (ROOT / "apps/api/openapi.json").write_text(described, encoding="utf-8")
    doc.pop("servers", None)
    spec = json.dumps({"meta": meta, "doc": doc}, ensure_ascii=False, separators=(",", ":"))
    (WEB / "public/reference/catalog.js").write_text(
        f"window.ResanaReference({spec});\n", encoding="utf-8"
    )
    chapters = [{"id": g["id"], "en": g["en"][0], "fa": g["fa"][0]} for g in guides]
    (WEB / "src/components/feature-chapters.ts").write_text(
        "// Written by scripts/build_reference.py from scripts/guides.json.\n"
        f"export const chapters = {json.dumps(chapters, ensure_ascii=False, indent=2)} as const;\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
