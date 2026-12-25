"""Round-trip re-parse fidelity test verifying machine readability."""

from vitrin_api.render.fidelity_checker import FidelityScorer


def test_roundtrip_fidelity_scorer():
    scorer = FidelityScorer()

    source_resume = {
        "basics": {
            "full_name": {"en": "Reza Moradi", "fa": "رضا مرادی"},
            "headline": {"en": "DevOps Architect", "fa": "معمار دواپس"},
            "contacts": {"email": "reza@example.com", "phone": "+989120000000"},
        },
        "experience": [
            {
                "company": {"en": "CloudScale", "fa": "کلوداسکیل"},
                "position": {"en": "Site Reliability Engineer", "fa": "مهندس قابلیت اطمینان"},
                "highlights": [{"text": {"en": "Reduced MTTR by 45%", "fa": "کاهش ۴۵ درصدی زمان بازیابی"}}],
            }
        ],
        "skills": [{"name": {"en": "Kubernetes", "fa": "کوبرنتیز"}}],
    }

    # High fidelity text containing all essential tokens
    exported_text = """
    Reza Moradi
    DevOps Architect
    reza@example.com | +989120000000
    CloudScale - Site Reliability Engineer
    Reduced MTTR by 45%
    Kubernetes
    """

    score = scorer.compute_fidelity(source_resume, exported_text, language="en")
    assert score >= 0.95, f"Expected fidelity >= 0.95, got {score}"

    # Severely degraded or corrupted text lacking sections
    corrupted_text = "Some random text without proper fields"
    bad_score = scorer.compute_fidelity(source_resume, corrupted_text, language="en")
    assert bad_score < 0.50
