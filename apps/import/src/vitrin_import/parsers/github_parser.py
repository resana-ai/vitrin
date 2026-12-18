"""Projects from a public GitHub profile, as facts that wait for the person's yes."""

import re
from typing import Any

LOGIN = re.compile(r"[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}")
MAX_PROJECTS = 20
_MANIFESTS = {
    "package.json": "Node.js",
    "pyproject.toml": "Python",
    "requirements.txt": "Python",
    "go.mod": "Go",
    "Cargo.toml": "Rust",
}


def login_of(text: str) -> str:
    """The account name in "github.com/sara", "@sara" or "sara"; nothing when there is none."""
    name = re.sub(r"^(https?://)?(www\.)?github\.com/", "", text.strip(), flags=re.I).lstrip("@").split("/")[0]
    return name if LOGIN.fullmatch(name) else ""


def projects(repos: list[Any]) -> list[dict[str, Any]]:
    """The person's own repositories, the most noticed and most recent first. Copies of others' work stay out."""
    own = [r for r in repos if isinstance(r, dict) and not r.get("fork") and not r.get("private") and r.get("name")]
    own.sort(key=lambda r: str(r.get("pushed_at") or ""), reverse=True)
    own.sort(key=lambda r: int(r.get("stargazers_count") or 0), reverse=True)
    facts = []
    for repo in own[:MAX_PROJECTS]:
        url = f"https://github.com/{repo.get('full_name')}"
        payload = {
            "name": str(repo["name"])[:200],
            "description": str(repo.get("description") or "")[:1000],
            "url": url,
            "start_date": str(repo.get("created_at") or "")[:7],
            "end_date": str(repo.get("pushed_at") or "")[:7],
        }
        facts.append(
            {"type": "project", "payload": {k: v for k, v in payload.items() if v}, "evidence_ref": url}
        )
    used = dict.fromkeys(str(r["language"]) for r in own if r.get("language"))
    facts += [{"type": "skill", "payload": {"name": language[:100]}} for language in list(used)[:15]]
    return facts


class GitHubRepoAnalyzer:
    """Derives project facts from manifests and the person's own commit count."""

    @staticmethod
    def analyze_repository(repo_name: str, files: dict[str, str], author_commits: int) -> dict[str, Any]:
        stack = sorted({name for manifest, name in _MANIFESTS.items() if manifest in files})
        if "tsconfig.json" in files:
            stack.append("TypeScript")
        tools_fa, tools_en = "، ".join(stack), ", ".join(stack)
        return {
            "repo": repo_name,
            "stack": stack,
            "own_commits": author_commits,
            "summary_draft": {
                "fa": f"{author_commits} کامیت در {repo_name}" + (f" ({tools_fa})" if stack else ""),
                "en": f"{author_commits} commits to {repo_name}" + (f" ({tools_en})" if stack else ""),
            },
            "evidence_urls": [f"https://github.com/{repo_name}"],
        }
