"""Pydantic v2 document models for resume.v1 bilingual schema."""

import uuid
from typing import Any, Literal

from pydantic import BaseModel, Field


class LocalizedText(BaseModel):
    """Bilingual localized string with translation state tracking."""

    fa: str = Field(default="", description="Persian representation")
    en: str = Field(default="", description="English representation")
    translation_status: Literal["synced", "needs_review", "manual_override"] = Field(
        default="synced",
        description="Translation synchronization status between fa and en",
    )


class ContactLink(BaseModel):
    label: str
    url: str


class Location(BaseModel):
    city: LocalizedText = Field(default_factory=LocalizedText)
    country: LocalizedText = Field(default_factory=LocalizedText)


class Demographics(BaseModel):
    """Optional domestic fields; hidden by default on international/English exports."""

    military_status: LocalizedText = Field(default_factory=LocalizedText)
    marital_status: LocalizedText = Field(default_factory=LocalizedText)
    birth_date: str | None = None


class Contacts(BaseModel):
    email: str = Field(..., description="Primary email address")
    phone: str | None = None
    location: Location = Field(default_factory=Location)
    links: list[ContactLink] = Field(default_factory=list)


class ResumeBasics(BaseModel):
    full_name: LocalizedText = Field(default_factory=LocalizedText)
    headline: LocalizedText = Field(default_factory=LocalizedText)
    summary: LocalizedText = Field(default_factory=LocalizedText)
    avatar_url: str | None = None
    photo: uuid.UUID | None = Field(default=None, description="A picture of the person, kept by Vitrin (GET /v1/photos/{id})")
    contacts: Contacts
    demographics: Demographics = Field(default_factory=Demographics)


class Highlight(BaseModel):
    hidden: bool = Field(default=False, description="Kept in the résumé, printed nowhere and never sent out")
    text: LocalizedText = Field(default_factory=LocalizedText)
    fact_refs: list[uuid.UUID] = Field(
        default_factory=list,
        description="IDs of confirmed facts grounding this claim (Fact Lock)",
    )


class ExperienceItem(BaseModel):
    hidden: bool = Field(default=False, description="Kept in the résumé, printed nowhere and never sent out")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company: LocalizedText = Field(default_factory=LocalizedText)
    position: LocalizedText = Field(default_factory=LocalizedText)
    location: LocalizedText = Field(default_factory=LocalizedText)
    start_date: str
    end_date: str | None = None
    current: bool = False
    highlights: list[Highlight] = Field(default_factory=list)


class EducationItem(BaseModel):
    hidden: bool = Field(default=False, description="Kept in the résumé, printed nowhere and never sent out")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    institution: LocalizedText = Field(default_factory=LocalizedText)
    degree: LocalizedText = Field(default_factory=LocalizedText)
    field_of_study: LocalizedText = Field(default_factory=LocalizedText)
    start_date: str
    end_date: str | None = None
    grade: str | None = None


class SkillItem(BaseModel):
    hidden: bool = Field(default=False, description="Kept in the résumé, printed nowhere and never sent out")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: LocalizedText = Field(default_factory=LocalizedText)
    category: str = Field(default="Technical")
    level: Literal["beginner", "intermediate", "advanced", "expert"] = "intermediate"
    standard_skill_id: str | None = None


class ProjectItem(BaseModel):
    hidden: bool = Field(default=False, description="Kept in the résumé, printed nowhere and never sent out")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: LocalizedText = Field(default_factory=LocalizedText)
    description: LocalizedText = Field(default_factory=LocalizedText)
    repo_url: str | None = None
    live_url: str | None = None
    technologies: list[str] = Field(default_factory=list)
    highlights: list[Highlight] = Field(default_factory=list)


class CertificateItem(BaseModel):
    hidden: bool = Field(default=False, description="Kept in the résumé, printed nowhere and never sent out")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: LocalizedText = Field(default_factory=LocalizedText)
    issuer: LocalizedText = Field(default_factory=LocalizedText)
    issue_date: str
    url: str | None = None


class LanguageItem(BaseModel):
    hidden: bool = Field(default=False, description="Kept in the résumé, printed nowhere and never sent out")
    language: LocalizedText = Field(default_factory=LocalizedText)
    proficiency: Literal["native", "fluent", "professional", "conversational", "basic"] = "fluent"


class CourseItem(BaseModel):
    hidden: bool = Field(default=False, description="Kept in the résumé, printed nowhere and never sent out")
    name: LocalizedText = Field(default_factory=LocalizedText)
    institution: LocalizedText = Field(default_factory=LocalizedText)
    date: str | None = None
    url: str | None = None


class AwardItem(BaseModel):
    hidden: bool = Field(default=False, description="Kept in the résumé, printed nowhere and never sent out")
    title: LocalizedText = Field(default_factory=LocalizedText)
    issuer: LocalizedText = Field(default_factory=LocalizedText)
    date: str | None = None
    description: LocalizedText = Field(default_factory=LocalizedText)


class PublicationItem(BaseModel):
    hidden: bool = Field(default=False, description="Kept in the résumé, printed nowhere and never sent out")
    title: LocalizedText = Field(default_factory=LocalizedText)
    publisher: LocalizedText = Field(default_factory=LocalizedText)
    date: str | None = None
    url: str | None = None
    description: LocalizedText = Field(default_factory=LocalizedText)


class VolunteeringItem(BaseModel):
    hidden: bool = Field(default=False, description="Kept in the résumé, printed nowhere and never sent out")
    role: LocalizedText = Field(default_factory=LocalizedText)
    organization: LocalizedText = Field(default_factory=LocalizedText)
    start_date: str | None = None
    end_date: str | None = None
    highlights: list[Highlight] = Field(default_factory=list)


class ReferenceItem(BaseModel):
    """Somebody else's address: shared only when the owner shows contact details."""

    hidden: bool = Field(default=False, description="Kept in the résumé, printed nowhere and never sent out")
    name: LocalizedText = Field(default_factory=LocalizedText)
    position: LocalizedText = Field(default_factory=LocalizedText)
    company: LocalizedText = Field(default_factory=LocalizedText)
    email: str | None = None
    phone: str | None = None
    description: LocalizedText = Field(default_factory=LocalizedText)


class OwnItem(BaseModel):
    hidden: bool = Field(default=False, description="Kept in the résumé, printed nowhere and never sent out")
    title: LocalizedText = Field(default_factory=LocalizedText)
    subtitle: LocalizedText = Field(default_factory=LocalizedText)
    start_date: str | None = None
    end_date: str | None = None
    url: str | None = None
    description: LocalizedText = Field(default_factory=LocalizedText)
    highlights: list[Highlight] = Field(default_factory=list)


class OwnSection(BaseModel):
    """A section the person named."""

    id: str
    title: LocalizedText = Field(default_factory=LocalizedText)
    items: list[OwnItem] = Field(default_factory=list)


class ResumeContentV1(BaseModel):
    """Complete resume.v1 structured JSON payload."""

    schema_version: Literal["resume.v1"] = "resume.v1"
    basics: ResumeBasics
    experience: list[ExperienceItem] = Field(default_factory=list)
    education: list[EducationItem] = Field(default_factory=list)
    skills: list[SkillItem] = Field(default_factory=list)
    projects: list[ProjectItem] = Field(default_factory=list)
    certificates: list[CertificateItem] = Field(default_factory=list)
    languages: list[LanguageItem] = Field(default_factory=list)
    # added later; readers that do not know them lose nothing they had before
    courses: list[CourseItem] = Field(default_factory=list)
    awards: list[AwardItem] = Field(default_factory=list)
    publications: list[PublicationItem] = Field(default_factory=list)
    volunteering: list[VolunteeringItem] = Field(default_factory=list)
    references: list[ReferenceItem] = Field(default_factory=list)
    custom: list[OwnSection] = Field(default_factory=list)
    design: dict[str, Any] | None = Field(default=None, description="Vitrin's own print settings; others ignore them")
