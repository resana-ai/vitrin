"""End-to-End Integration Test for complete Vitrin candidate and showcase user journey.

Covering:
1. Master Resume Creation
2. Fact Recording & Confirmation
3. AI Grounded Bullet Rewriting
4. PDF Resume Export Request
5. Public Showcase Configuration & Publishing
6. Public Profile Access & Contact PII Sanitization
7. Proof-of-Work Challenge Generation & In-Browser Solution
8. Secure Contact Message Dispatch with Anti-Spam Filtering
"""

import hashlib

import pytest
from httpx import AsyncClient
from model_double import ScriptedModel

pytestmark = pytest.mark.integration


def solve_pow(challenge: str, difficulty: int = 3) -> int:
    """Solve Proof-of-Work challenge matching zero prefix."""
    prefix = "0" * difficulty
    nonce = 0
    while True:
        data = f"{challenge}:{nonce}".encode()
        h = hashlib.sha256(data).hexdigest()
        if h.startswith(prefix):
            return nonce
        nonce += 1


async def test_full_candidate_and_visitor_journey(api: AsyncClient, model: ScriptedModel) -> None:
    client = api
    model.answers["rewrite"] = {"rewritten_text": "Built distributed backend services with Python."}

    # -----------------------------------------------------------------
    # Step 1: Create Master Resume
    # -----------------------------------------------------------------
    create_resume_res = await client.post(
        "/v1/resumes",
        json={
            "title": "Senior Distributed Systems Engineer",
            "template_id": "ats_classic_v1",
            "languages": ["fa", "en"],
            "content": {
                "basics": {
                    "full_name": "Alireza Rezaei",
                    "headline": "Lead Systems Architect",
                    "contacts": {"email": "alireza@resana.ai", "phone": "+989123456789"},
                },
                "experience": [
                    {"company": "Resana Tech", "title": "Lead Architect", "start_date": "1401"}
                ],
                "skills": ["Python", "FastAPI", "PostgreSQL", "Docker"],
            },
        },
    )
    assert create_resume_res.status_code == 201
    resume_data = create_resume_res.json()
    resume_id = resume_data["id"]
    assert resume_id is not None
    assert resume_data["title"] == "Senior Distributed Systems Engineer"

    # -----------------------------------------------------------------
    # Step 2: Record and Confirm Fact in Ledger
    # -----------------------------------------------------------------
    fact_res = await client.post(
        "/v1/facts",
        json={
            "type": "skill",
            "payload": {"name": "Python", "proficiency": "expert"},
            "provenance": "manual",
        },
    )
    assert fact_res.status_code == 201
    fact_data = fact_res.json()
    fact_id = fact_data["id"]
    assert fact_data["status"] == "confirmed"  # the person typed it themselves

    # Confirm fact
    confirm_res = await client.post(f"/v1/facts/{fact_id}/confirm")
    assert confirm_res.status_code == 200
    assert confirm_res.json()["status"] == "confirmed"

    # -----------------------------------------------------------------
    # Step 3: AI Bullet Rewriting (Fact-Lock enforced)
    # -----------------------------------------------------------------
    rewrite_res = await client.post(
        "/v1/ai/rewrite",
        json={
            "bullet_text": "Worked on distributed backend services with Python.",
            "resume_id": resume_id,
        },
    )
    assert rewrite_res.status_code == 200
    assert rewrite_res.json()["rewritten_text"] == "Built distributed backend services with Python."

    # -----------------------------------------------------------------
    # Step 4: PDF Export Generation
    # -----------------------------------------------------------------
    pdf_res = await client.post(
        "/v1/exports",
        json={
            "resume_id": resume_id,
            "format": "pdf",
            "language": "fa",
            "paper_size": "A4",
        },
    )
    assert pdf_res.status_code == 201
    export_data = pdf_res.json()
    assert "id" in export_data
    assert export_data["format"] == "pdf"
    assert export_data["status"] in ("ready", "completed")

    # -----------------------------------------------------------------
    # Step 5: Configure & Publish Public Showcase Page
    # -----------------------------------------------------------------
    page_res = await client.put(
        "/v1/pages",
        json={
            "username": "alireza-rezaei",
            "theme": "dark-blue",
            "contact_enabled": True,
        },
    )
    assert page_res.status_code == 200
    assert page_res.json()["username"] == "alireza-rezaei"

    # Publish page
    pub_res = await client.post("/v1/pages/publish", json={"publish": True, "visibility": "public"})
    assert pub_res.status_code == 200
    assert pub_res.json()["status"] == "published"

    # -----------------------------------------------------------------
    # Step 6: Public Visitor views Showcase Page
    # -----------------------------------------------------------------
    public_page_res = await client.get("/v1/public/pages/alireza-rezaei")
    assert public_page_res.status_code == 200
    pub_data = public_page_res.json()
    assert pub_data["username"] == "alireza-rezaei"
    assert pub_data["theme"] == "dark-blue"
    assert pub_data["contact_enabled"] is True
    # Verify privacy: raw phone/email concealed
    contacts = pub_data["profile"]["contacts"]
    assert "email" not in contacts
    assert "phone" not in contacts
    assert "has_email" in contacts
    assert "has_phone" in contacts

    # -----------------------------------------------------------------
    # Step 7: Proof-of-Work Challenge & Contact Submission
    # -----------------------------------------------------------------
    challenge_res = await client.post("/v1/public/pages/alireza-rezaei/challenge")
    assert challenge_res.status_code == 200
    challenge_data = challenge_res.json()
    challenge_token = challenge_data["challenge"]
    difficulty = challenge_data.get("difficulty", 3)

    # Solve PoW
    nonce = solve_pow(challenge_token, difficulty)

    # Submit contact message
    contact_res = await client.post(
        "/v1/public/pages/alireza-rezaei/contact",
        json={
            "sender_name": "Recruiter Team",
            "sender_contact": "recruiter@innovators.tech",
            "message": "We reviewed your showcase and would love to interview you for Principal Architect.",
            "challenge_token": challenge_token,
            "nonce": nonce,
        },
    )
    assert contact_res.status_code == 201
    contact_body = contact_res.json()
    assert contact_body["status"] == "sent"
    assert "message_id" in contact_body
