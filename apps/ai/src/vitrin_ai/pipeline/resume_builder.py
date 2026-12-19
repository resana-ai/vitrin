"""A résumé drafted from the person's own story, or read from their old one. It adds nothing to either."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field
from vitrin_ai.fact_lock.validator import JUDGE, FactLockValidator
from vitrin_ai.lexicon import fold
from vitrin_ai.llm import AIUnavailable, ChatModel, FactLockFailed, ask

SYSTEM = (
    "You turn what a person wrote about their career into structured data, in `language`. Copy names, titles, places, "
    "dates and skills exactly as written; leave out whatever is not there. Highlights restate their sentences "
    "briefly, without new claims or numbers. `avoid` lists what an earlier try wrongly added. Answer "
    '{"full_name": "", "headline": "", "summary": "", "experience": [{"company": "", "position": "", "start_date": "", '
    '"end_date": "", "highlights": [""]}], "education": [{"institution": "", "degree": "", "field_of_study": "", '
    '"start_date": "", "end_date": ""}], "skills": [""], "projects": [{"name": "", "description": ""}], '
    '"certificates": [{"name": "", "issuer": "", "issue_date": ""}], "languages": [""]}.'
)
# free sentences; every other string must be copied from the source word for word
_SENTENCES = {"summary", "highlights", "description"}
_SHAPE: dict[str, tuple[str, ...]] = {
    "experience": ("company", "position", "start_date", "end_date", "highlights"),
    "education": ("institution", "degree", "field_of_study", "start_date", "end_date"),
    "projects": ("name", "description"),
    "certificates": ("name", "issuer", "issue_date"),
}


class ResumeBuilderResult(BaseModel):
    data: dict[str, Any]
    removed: list[str] = Field(default_factory=list)  # what the model wrote and the person never said
    source: str = "ai"


class ResumeBuilderPipeline:
    """Structures a person's own words. Whatever is not in them is dropped before anyone sees it."""

    def __init__(self) -> None:
        self.validator = FactLockValidator()

    async def extract(self, text: str, model: ChatModel, language: str = "en") -> tuple[dict[str, Any], list[str]]:
        """Plain fields as ``_SHAPE`` names them, and what was refused."""
        avoid: list[str] = []
        for _ in range(2):
            answer = await ask(model, "structure", SYSTEM, {"text": text, "language": language, "avoid": avoid})
            removed: list[str] = []
            data = self._keep(answer, text, removed)
            sentences = [data.get("summary", "")]
            sentences += [h for job in data["experience"] for h in job.get("highlights", [])]
            sentences += [p.get("description", "") for p in data["projects"]]
            written = "\n".join(s for s in sentences if s)
            if not written:
                return data, removed
            verdict = await ask(model, "fact_check", JUDGE, {"text": written, "sources": [text]})
            if verdict.get("supported") is True and verdict.get("unsupported") == []:
                return data, removed
            raw = verdict.get("unsupported")
            avoid = [str(item) for item in raw] if isinstance(raw, list) and raw else [written]
        raise FactLockFailed(avoid)

    async def build_from_story(
        self,
        user_story: str,
        model: ChatModel,
        candidate_profile: dict[str, Any] | None = None,
        language: str = "en",
    ) -> ResumeBuilderResult:
        """``data`` is resume.v1 content. Contact details come from the existing profile, never from the model."""
        data, removed = await self.extract(user_story, model, language)
        # No story fields means there is no draft to review. Check before
        # copying any profile fields, which could disguise an empty result.
        if not any(data.values()):
            if removed:
                raise FactLockFailed(removed)
            raise AIUnavailable("The writing assistant returned an empty résumé")
        profile = candidate_profile or {}
        basics = dict(profile.get("basics") or {})
        for key in ("full_name", "headline", "summary"):
            if data.get(key):
                basics[key] = {**_localized(basics.get(key)), language: data[key]}

        def local(item: dict[str, Any], *keys: str) -> dict[str, Any]:
            return {k: {language: v} if k in keys else v for k, v in item.items()}

        content = {
            **profile,
            "schema_version": "resume.v1",
            "basics": basics,
            "experience": [
                {
                    **local(job, "company", "position"),
                    "highlights": [{"text": {language: h}} for h in job.get("highlights", [])],
                }
                for job in data["experience"]
            ],
            "education": [local(e, "institution", "degree", "field_of_study") for e in data["education"]],
            "skills": [{"name": {language: name}} for name in data["skills"]],
            "projects": [local(p, "name", "description") for p in data["projects"]],
            "certificates": [local(c, "name", "issuer") for c in data["certificates"]],
            "languages": [{"language": {language: name}} for name in data["languages"]],
        }
        # a section the story does not touch stays as it was
        content |= {k: profile[k] for k in (*_SHAPE, "skills", "languages") if not content[k] and profile.get(k)}
        return ResumeBuilderResult(data=content, removed=removed)

    def _keep(self, answer: dict[str, Any], text: str, removed: list[str]) -> dict[str, Any]:
        folded = fold(text)

        def allowed(key: str, value: Any) -> str:
            said = str(value or "").strip()
            if not said:
                return ""
            copied = fold(said) in folded
            if copied or (key in _SENTENCES and self.validator.validate(said, [], [text]).is_valid):
                return said
            removed.append(said)
            return ""

        def strings(key: str, value: Any) -> list[str]:
            return [kept for item in (value if isinstance(value, list) else []) if (kept := allowed(key, item))]

        out: dict[str, Any] = {k: allowed(k, answer.get(k)) for k in ("full_name", "headline", "summary")}
        for section, fields in _SHAPE.items():
            out[section] = []
            rows = answer.get(section)
            for row in rows if isinstance(rows, list) else []:
                if not isinstance(row, dict):
                    continue
                item = {
                    f: strings(f, row.get(f)) if f == "highlights" else allowed(f, row.get(f)) for f in fields
                }
                if item[fields[0]] or item[fields[1]]:  # a job without employer and title says nothing
                    out[section].append({k: v for k, v in item.items() if v})
        out["skills"] = strings("skills", answer.get("skills"))
        out["languages"] = strings("languages", answer.get("languages"))
        return out

    @staticmethod
    def normalize_profile_to_latex(resume_content: dict[str, Any], language: str = "en") -> dict[str, Any]:
        """Convert Vitrin's internal bilingual schema into the canonical LaTeX template format."""
        basics = resume_content.get("basics") or resume_content.get("personal") or {}
        contacts = basics.get("contacts") or {}

        def resolve(val: Any) -> str:
            if isinstance(val, dict):
                return str(val.get(language) or val.get("en") or val.get("fa") or "")
            return str(val) if val is not None else ""

        full_name = resolve(basics.get("full_name") or basics.get("name"))
        title = resolve(basics.get("headline") or basics.get("title"))
        summary = resolve(basics.get("summary"))

        experience = []
        for e in resume_content.get("experience", []):
            hls = []
            for h in e.get("highlights", []):
                if isinstance(h, dict):
                    hls.append(resolve(h.get("text")))
                else:
                    hls.append(resolve(h))
            experience.append({
                "title": resolve(e.get("position") or e.get("title")),
                "company": resolve(e.get("company")),
                "location": resolve(e.get("location")),
                "start_date": str(e.get("start_date") or ""),
                "end_date": str(e.get("end_date") or ""),
                "highlights": [h for h in hls if h],
                "technologies": e.get("technologies", []),
            })

        # Skills categories
        skills_raw = resume_content.get("skills", [])
        if skills_raw and isinstance(skills_raw[0], dict) and "category" in skills_raw[0]:
            skills_categories = skills_raw
        else:
            items = []
            for s in skills_raw:
                if isinstance(s, dict):
                    items.append(resolve(s.get("name")))
                else:
                    items.append(str(s))
            skills_categories = [{"category": "Skills" if language == "en" else "مهارت‌ها", "items": items}] if items else []  # noqa: RUF001

        education = [
            {
                "degree": resolve(ed.get("degree")),
                "institution": resolve(ed.get("institution")),
                "location": resolve(ed.get("location")),
                "start_date": str(ed.get("start_date") or ""),
                "end_date": str(ed.get("end_date") or ""),
                "gpa": str(ed.get("gpa") or ""),
                "details": [resolve(d) for d in ed.get("details", []) if resolve(d)],
            }
            for ed in resume_content.get("education", [])
        ]

        languages_list = [
            {
                "name": resolve(lg.get("name") or lg.get("language")),
                "proficiency": str(lg.get("proficiency") or ""),
            }
            for lg in resume_content.get("languages", [])
            if isinstance(lg, dict)
        ]

        return {
            "personal": {
                "name": full_name,
                "title": title,
                "email": contacts.get("email") or basics.get("email", ""),
                "phone": contacts.get("phone") or basics.get("phone", ""),
                "location": contacts.get("location") or basics.get("location", ""),
                "linkedin": contacts.get("linkedin") or basics.get("linkedin", ""),
                "github": contacts.get("github") or basics.get("github", ""),
                "website": contacts.get("website") or basics.get("website", ""),
                "summary": summary,
            },
            "experience": experience,
            "skills": skills_categories,
            "education": education,
            "languages": languages_list,
            "projects": resume_content.get("projects", []),
            "certifications": resume_content.get("certifications", []),
        }


def _localized(value: Any) -> dict[str, Any]:
    if isinstance(value, dict):
        return dict(value)
    text = str(value or "")
    return {"fa" if any("\u0600" <= c <= "\u06ff" for c in text) else "en": text} if text else {}
