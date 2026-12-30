"""Run the real Flux CLI with only local, synthetic names and no cloud tools."""

from __future__ import annotations

import json
import os
import stat
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pytest

CLOUD = Path(__file__).resolve().parents[1]
CHART = json.loads((CLOUD / "product.json").read_text(encoding="utf-8"))["chart"]
ARGS = [
    "--namespace",
    "review",
    "--source",
    "example-source",
    "--service-account",
    "reviewer",
    "--values-secret",
    "review-values",
]


def run(folder: Path, *options: str) -> subprocess.CompletedProcess[bytes]:
    return subprocess.run(  # noqa: S603
        [sys.executable, "-I", "-B", str(CLOUD / "run.py"), "flux", *options],
        cwd=folder,
        capture_output=True,
        env={"PATH": "", "KUBECONFIG": str(folder / "absent")},
        check=False,
        timeout=15,
    )


def test_pipe_and_private_file_match(tmp_path: Path) -> None:
    stream = run(tmp_path, *ARGS)
    assert stream.returncode == 0
    assert not stream.stderr
    assert not list(tmp_path.iterdir())
    named = run(tmp_path, *ARGS[:-2], "--values-ref", ARGS[-1])
    assert named.returncode == 0
    assert named.stdout == stream.stdout
    resource = json.loads(stream.stdout)
    assert resource["kind"] == "HelmRelease"
    assert resource["metadata"] == {"name": CHART, "namespace": "review"}
    spec = resource["spec"]
    assert spec["suspend"] is True
    assert spec["serviceAccountName"] == "reviewer"
    chart = spec["chart"]["spec"]
    assert chart["sourceRef"] == {"kind": "GitRepository", "name": "example-source"}
    assert chart["chart"] == "./deploy/helm/" + CHART
    reference = {"kind": "Secret", "name": "review-values", "valuesKey": "values.yaml"}
    assert spec["valuesFrom"] == [reference]
    assert "values" not in spec

    target = tmp_path / "release review.json"
    saved = run(tmp_path, *ARGS, "--output", target.name)
    assert saved.returncode == 0
    assert not saved.stdout
    assert not saved.stderr
    assert target.read_bytes() == stream.stdout
    if os.name == "posix":
        assert stat.S_IMODE(target.stat().st_mode) == 0o600
    assert list(tmp_path.iterdir()) == [target]


def test_existing_paths_are_preserved(tmp_path: Path) -> None:
    current = tmp_path / "release.json"
    current.write_bytes(b"previous version")
    for path in (current, tmp_path, tmp_path / "missing" / "new.json"):
        result = run(tmp_path, *ARGS, "--output", str(path))
        assert result.returncode != 0
        assert not result.stdout
        assert b"Traceback" not in result.stderr
        assert current.read_bytes() == b"previous version"
        assert list(tmp_path.iterdir()) == [current]


@pytest.mark.skipif(os.name != "posix", reason="symlink creation may require privileges")
def test_refuses_both_link_types(tmp_path: Path) -> None:
    actual = tmp_path / "actual.json"
    pointer = tmp_path / "release.json"
    pointer.symlink_to(actual)
    assert run(tmp_path, *ARGS, "--output", pointer.name).returncode != 0
    assert pointer.is_symlink()
    assert not actual.exists()
    actual.write_bytes(b"existing")
    assert run(tmp_path, *ARGS, "--output", pointer.name).returncode != 0
    assert pointer.is_symlink()
    assert actual.read_bytes() == b"existing"


def test_only_one_creator_wins(tmp_path: Path) -> None:
    target = tmp_path / "release.json"
    with ThreadPoolExecutor(max_workers=2) as pool:
        one = pool.submit(run, tmp_path, *ARGS[:-1], "first", "--output", target.name)
        two = pool.submit(run, tmp_path, *ARGS[:-1], "second", "--output", target.name)
    first, second = one.result(), two.result()
    assert (first.returncode == 0) != (second.returncode == 0)
    winner = "first" if first.returncode == 0 else "second"
    assert json.loads(target.read_bytes())["spec"]["valuesFrom"][0]["name"] == winner
    assert list(tmp_path.iterdir()) == [target]


def test_invalid_reference_never_emitted(tmp_path: Path) -> None:
    invalid = "ignored/invalid"
    rejected = run(tmp_path, *ARGS[:-1], invalid, "--output", "new.json")
    assert rejected.returncode == 2
    assert not rejected.stdout
    assert invalid.encode() not in rejected.stderr
    assert not list(tmp_path.iterdir())
    help_text = run(tmp_path, "--help")
    assert help_text.returncode == 0
    assert b"--values-secret SECRET_NAME" in help_text.stdout
    assert b"--output FILE" in help_text.stdout
