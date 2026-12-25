"""Unit tests for CV, LinkedIn, and GitHub parsers."""

import io
import zipfile

import pytest
from vitrin_import.parsers.github_parser import GitHubRepoAnalyzer
from vitrin_import.parsers.linkedin_parser import LinkedInExportParser, UnreadableArchive


def test_linkedin_parser_privacy_filter():
    """Verify LinkedIn parser strictly ignores non-career files and parses allowed CSVs."""
    zip_buffer = io.BytesIO()
    with zipfile.ZipFile(zip_buffer, "w") as zf:
        # Allowed professional file
        positions_csv = "Company Name,Title,Started On,Finished On,Description\nResana,Senior Engineer,2022,Present,Backend development\n"
        zf.writestr("Positions.csv", positions_csv)

        # Prohibited/private files that MUST be discarded
        zf.writestr("Messages.csv", "From,To,Body\nAlice,Bob,Secret personal message\n")
        zf.writestr("Connections.csv", "First Name,Last Name\nJohn,Doe\n")

    result = LinkedInExportParser.parse_archive(zip_buffer.getvalue())

    assert result["extracted_count"] == 1
    assert result["facts"][0]["type"] == "employment"
    assert result["facts"][0]["payload"]["company"] == "Resana"
    assert result["facts"][0]["payload"]["title"] == "Senior Engineer"


def test_github_analyzer_stack_detection():
    """Verify GitHub analyzer extracts tech stack and commit counts."""
    files = {
        "pyproject.toml": "[tool.uv]",
        "package.json": '{"name": "test"}',
    }

    result = GitHubRepoAnalyzer.analyze_repository(
        repo_name="resana-ai/vitrin",
        files=files,
        author_commits=42,
    )

    assert result["repo"] == "resana-ai/vitrin"
    assert "Python" in result["stack"]
    assert "Node.js" in result["stack"]
    assert result["own_commits"] == 42
    assert "fa" in result["summary_draft"]
    assert "en" in result["summary_draft"]
    assert "42" not in result["summary_draft"]["en"] or "commit" in result["summary_draft"]["en"]


def test_something_that_is_not_an_archive_is_refused():
    with pytest.raises(UnreadableArchive):
        LinkedInExportParser.parse_archive(b"PK\x03\x04 not really a zip")
