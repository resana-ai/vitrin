import pytest

from vitrin_api.core_auth import issuer


def test_host_issuer_matches_local_core(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("CORE_ISSUER", raising=False)
    assert issuer() == "http://localhost:8080"
    monkeypatch.setenv("CORE_ISSUER", "https://login.example.org/")
    assert issuer() == "https://login.example.org"
