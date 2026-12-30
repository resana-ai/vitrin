"""Unit tests for Proof-of-Work (PoW) CAPTCHA challenge generation and verification."""

import hashlib

from vitrin_api.services.contact_service import PoWCaptchaService


def test_pow_challenge_generation_and_verification():
    service = PoWCaptchaService(b"unit test key")

    # Generate a lightweight challenge with difficulty 2 for quick unit test execution
    challenge_data = service.generate_challenge(difficulty=2)
    assert "challenge" in challenge_data
    assert challenge_data["difficulty"] == 2

    challenge_str = challenge_data["challenge"]
    target_prefix = "0" * challenge_data["difficulty"]

    # Solve challenge (find nonce)
    nonce = 0
    while True:
        candidate = f"{challenge_str}:{nonce}"
        digest = hashlib.sha256(candidate.encode("utf-8")).hexdigest()
        if digest.startswith(target_prefix):
            break
        nonce += 1

    # Verify correct solution
    is_valid = service.verify_solution(challenge_str, nonce, difficulty=2)
    assert is_valid is True

    # A random offset can itself be valid. Check the already rejected input
    # when present, and always verify rejection of a mismatched challenge.
    if nonce > 0:
        assert not service.verify_solution(challenge_str, nonce - 1, difficulty=2)
    assert not service.verify_solution("invalid", nonce, difficulty=2)


def test_a_challenge_is_bound_to_its_page_its_key_and_its_time():
    service = PoWCaptchaService(b"unit test key")
    challenge = service.generate_challenge(difficulty=0, audience="sara")["challenge"]
    assert service.verify_solution(challenge, 1, difficulty=0, audience="sara")
    assert not service.verify_solution(challenge, 1, difficulty=0, audience="reza")
    assert not PoWCaptchaService(b"another key").verify_solution(challenge, 1, difficulty=0, audience="sara")
    # an easier check than the server asks for
    assert not service.verify_solution(challenge, 1, difficulty=4, audience="sara")
    old = PoWCaptchaService(b"unit test key", expiry_seconds=-1).generate_challenge(difficulty=0)["challenge"]
    assert not service.verify_solution(old, 1, difficulty=0)
