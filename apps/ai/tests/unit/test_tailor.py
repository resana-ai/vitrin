from vitrin_ai.pipeline.job_matcher import JobMatcher
from vitrin_ai.pipeline.tailor import TailorPipeline


def test_job_matcher_requirement_extraction():
    matcher = JobMatcher()
    job_text = """
    We are looking for a Senior Python Engineer with 5+ years of experience.
    Requirements:
    - Strong proficiency in Python and FastAPI
    - Experience with PostgreSQL and database optimization
    - Knowledge of Docker and Kubernetes
    - Fluency in English
    """

    requirements = matcher.extract_requirements(job_text)
    assert len(requirements) >= 4
    req_skills = [r["name"].lower() for r in requirements if r["category"] == "skill"]
    assert "python" in req_skills
    assert "fastapi" in req_skills
    assert "postgresql" in req_skills


def test_tailor_pipeline_coverage_calculation():
    tailor = TailorPipeline()
    extracted_reqs = [
        {"id": "r1", "name": "Python", "category": "skill"},
        {"id": "r2", "name": "FastAPI", "category": "skill"},
        {"id": "r3", "name": "Kubernetes", "category": "skill"},
        {"id": "r4", "name": "Rust", "category": "skill"},
    ]

    candidate_facts = [
        {"id": "f1", "type": "skill", "value": "Python", "status": "confirmed"},
        {"id": "f2", "type": "skill", "value": "FastAPI", "status": "confirmed"},
        {"id": "f3", "type": "skill", "value": "Docker", "status": "confirmed"},
    ]

    coverage = tailor.compute_coverage(extracted_reqs, candidate_facts)
    # Python & FastAPI are confirmed: have
    assert "Python" in coverage["have"]
    assert "FastAPI" in coverage["have"]
    # Kubernetes has related Docker: maybe or missing
    # Rust is completely missing
    assert "Rust" in coverage["missing"]
    # Fact-Lock check: no hallucinated 'have' for unpossessed skills
    assert "Rust" not in coverage["have"]
