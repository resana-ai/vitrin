"""Rule-based analysis of a résumé version, kept so that progress can be seen."""

import uuid

from sqlalchemy.ext.asyncio import AsyncSession
from vitrin_ai.pipeline.ats_checker import ATSChecker

from vitrin_api.models import Analysis, Resume, ResumeVersion


async def analyze(session: AsyncSession, owner_id: str, resume: Resume, version: ResumeVersion) -> Analysis:
    result = ATSChecker().evaluate(version.content)
    analysis = Analysis(
        id=uuid.uuid4(),
        owner_id=owner_id,
        resume_id=resume.id,
        version_no=version.version_no,
        score=result["score"],
        category_scores=result["category_scores"],
        findings=result["findings"],
        rubric_version=result["rubric_version"],
    )
    session.add(analysis)
    await session.flush()
    return analysis
