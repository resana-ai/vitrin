"""Exercise native release plans, immutable receipts and verified image joins."""

from __future__ import annotations

import copy
import json
import os
import runpy
import subprocess
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock

import pytest

FRONTENDS = {"web"}


def pin(ch: str) -> str:
    return "sha256:" + ch * 64


def descriptors(arch: str, child: str, proof: str) -> list[dict]:
    return [
        {"platform": {"os": "linux", "architecture": arch}, "digest": pin(child)},
        {
            "platform": {"os": "unknown", "architecture": "unknown"},
            "digest": pin(proof),
            "annotations": {
                "vnd.docker.reference.type": "attestation-manifest",
                "vnd.docker.reference.digest": pin(child),
            },
        },
    ]


class TestNativeRelease:
    @pytest.fixture(autouse=True)
    def release(self, monkeypatch, tmp_path):
        self.monkeypatch = monkeypatch
        config = json.loads(Path(".github/release.json").read_text())
        self.chart = config["chart"]
        self.frontends = FRONTENDS
        self.target = sorted(self.frontends)[0]
        monkeypatch.delenv("BUILDX", raising=False)
        monkeypatch.setenv("GITHUB_REPOSITORY", "resana-ai/" + self.chart)
        monkeypatch.setenv("GITHUB_SHA", "a" * 40)
        monkeypatch.setenv("GITHUB_REF", "refs/tags/v1.2.3")
        monkeypatch.setenv("GITHUB_EVENT_NAME", "push")
        self.execute = Mock(side_effect=AssertionError("Unexpected external command"))
        monkeypatch.setattr(subprocess, "run", self.execute)
        release = runpy.run_path(".github/scripts/release.py")["Release"]
        self.job = release("v1.2.3", preview=False)
        self.image = self.job.image(self.target)
        self.parts = tmp_path / "parts"
        self.parts.mkdir()
        self.receipts = tmp_path / "receipts"
        self.receipts.mkdir()
        self.outputs = {}
        self.calls = []
        self.native_row = {}
        self.registry = {}
        self.sources = []
        children = []
        for arch, outer, child, proof in (("amd64", "1", "2", "3"), ("arm64", "4", "5", "6")):
            self.sources.append(self.image + "@" + pin(outer))
            values = descriptors(arch, child, proof)
            self.registry[pin(outer)] = {"manifests": values}
            self.registry[pin(proof)] = {
                "layers": [
                    {
                        "mediaType": "application/vnd.in-toto+json",
                        "annotations": {"in-toto.io/predicate-type": predicate},
                    }
                    for predicate in ("https://spdx.dev/Document", "https://slsa.dev/provenance/v1")
                ]
            }
            children.extend(copy.deepcopy(values))
            part = self.job.record(self.target, pin(outer)) | {"arch": arch}
            (self.parts / f"{self.target}-{arch}.json").write_text(json.dumps(part))
        self.registry[pin("7")] = {"manifests": list(reversed(children))}
        module = self.job.plan.__globals__
        monkeypatch.setitem(module, "capture", self.capture)
        monkeypatch.setitem(module, "output", self.outputs.__setitem__)

    def capture(self, *args, **kwargs):
        if args[:2] == ("git", "rev-parse"):
            return self.job.sha
        if args[:3] == ("docker", "buildx", "bake"):
            assert args[-1] == "--print"
            if kwargs["env"]["NATIVE_BY_DIGEST"] == "true":
                assert args[-2] == self.target
                assert not any(".tags=" in arg for arg in args)
                prefix = self.target + ".platform="
                platform = next(arg[len(prefix) :] for arg in args if arg.startswith(prefix))
                output = self.target + ".output="
                exporter = next(arg[len(output) :] for arg in args if arg.startswith(output))
                row = {
                    "labels": {
                        "org.opencontainers.image.source": self.job.source,
                        "org.opencontainers.image.revision": self.job.sha,
                        "org.opencontainers.image.version": self.job.version,
                    },
                    "platforms": [platform],
                    "dockerfile": "deploy/docker/next.Dockerfile",
                    "output": [exporter],
                    "attest": [{"type": "provenance", "mode": "max"}, "type=sbom"],
                    **self.native_row,
                }
                return json.dumps({"target": {self.target: row}})
            graph = {}
            for name in self.job.targets:
                engine = "next" if name in self.frontends else "python"
                graph[name] = {
                    "tags": [self.job.image(name) + ":1.2.3"],
                    "labels": {"org.opencontainers.image.source": self.job.source},
                    "platforms": ["linux/amd64", "linux/arm64"],
                    "dockerfile": f"deploy/docker/{engine}.Dockerfile",
                }
            return json.dumps({"target": graph})
        if args[:5] == ("docker", "buildx", "imagetools", "inspect", "--raw"):
            prefix, digest = args[5].split("@")
            assert prefix == self.image
            return json.dumps(self.registry[digest])
        if args[:4] == ("docker", "buildx", "imagetools", "create"):
            self.calls.append(args)
            assert list(args[-2:]) == self.sources
            assert args[args.index("--tag") + 1] == self.image + ":1.2.3"
            path = Path(args[args.index("--metadata-file") + 1])
            path.write_text(json.dumps({"containerimage.descriptor": {"digest": pin("7")}}))
            return ""
        raise AssertionError("Unexpected command shape")

    def publish(self):
        self.job.publish_image(self.target, self.receipts, self.parts)

    @pytest.mark.parametrize(
        ("arch", "cpu", "digest"),
        [("amd64", "x86_64", pin("1")), ("arm64", "aarch64", pin("4"))],
    )
    def test_each_native_build_uses_one_platform_and_no_tag(self, arch, cpu, digest):
        self.monkeypatch.setattr(os, "uname", lambda: SimpleNamespace(machine=cpu))

        def check_bake(args, **kwargs):
            assert args[:3] == ["docker", "buildx", "bake"]
            assert not any(".tags=" in arg for arg in args)
            assert kwargs["env"]["NATIVE_BY_DIGEST"] == "true"
            assert self.target + ".platform=linux/" + arch in args
            output = f"{self.target}.output=type=image,name={self.image}"
            assert output + ",push-by-digest=true,name-canonical=true,push=true" in args
            assert "--push" not in args
            assert "--provenance=mode=max" in args
            assert "--sbom=true" in args
            assert args[-1] == self.target
            path = Path(args[args.index("--metadata-file") + 1])
            path.write_text(json.dumps({self.target: {"containerimage.digest": digest}}))

        self.execute.side_effect = check_bake
        self.job.native(self.target, arch, self.receipts)
        assert self.outputs["reference"] == self.image + "@" + digest
        expected = self.parts / f"{self.target}-{arch}.json"
        received = self.receipts / expected.name
        assert json.loads(expected.read_text()) == json.loads(received.read_text())
        assert self.execute.call_count == 1
        assert set(json.loads(self.outputs["next_targets"])) == self.frontends

    @pytest.mark.parametrize(
        "row",
        [
            {"tags": ["ghcr.io/resana-ai/product/web:latest"]},
            {"platforms": ["linux/arm64"]},
            {"output": ["type=image,push=true"]},
            {"output": [{"type": "image", "name": "ghcr.io/other/wrong"}]},
            {"attest": ["type=provenance,mode=max"]},
            {"attest": ["type=sbom,disabled=true", "type=provenance,mode=max"]},
        ],
    )
    def test_unexpected_export_stops_before_build(self, row):
        self.native_row.update(row)
        with pytest.raises(ValueError, match=r"tags|platform|export|SPDX|attestation"):
            self.job.check_native_plan(self.target, "amd64")
        self.execute.assert_not_called()

    def test_wrong_architecture_fails_before_build(self):
        self.monkeypatch.setattr(os, "uname", lambda: SimpleNamespace(machine="x86_64"))
        with pytest.raises(ValueError, match="native runner"):
            self.job.native(self.target, "arm64", self.receipts)
        self.execute.assert_not_called()

    def test_promote_only_the_merged_index_digest(self):
        self.publish()
        assert len(self.calls) == 1
        assert self.outputs["digest"] == pin("7")
        assert self.outputs["image"] == self.image
        final = json.loads((self.receipts / f"{self.target}.json").read_text())
        assert final == self.job.record(self.target, pin("7"))

    @pytest.mark.parametrize(
        "invalid",
        [
            {"arch": "amd64"},
            {"repository": "ghcr.io/other/wrong"},
            {"version": "9.9.9"},
            {"revision": "b" * 40},
            {"preview": True},
            {"target": "api"},
            {"digest": "latest"},
            {"digest": pin("1")},
        ],
    )
    def test_wrong_receipt_stops_before_tagging(self, invalid):
        file = self.parts / f"{self.target}-arm64.json"
        file.write_text(json.dumps(json.loads(file.read_text()) | invalid))
        with pytest.raises(ValueError, match=r"mismatch|digest|platform"):
            self.publish()
        assert not self.calls
        assert "digest" not in self.outputs

    def test_missing_receipt_stops_before_tagging(self):
        (self.parts / f"{self.target}-arm64.json").unlink()
        with pytest.raises(ValueError, match="exactly two"):
            self.publish()
        assert not self.calls
        assert "digest" not in self.outputs

    @pytest.mark.parametrize("idx", [0, 1])
    def test_missing_either_attestation_stops_before_tagging(self, idx):
        self.registry[pin("6")]["layers"].pop(idx)
        with pytest.raises(ValueError, match="Missing"):
            self.publish()
        assert not self.calls
        assert "digest" not in self.outputs

    @pytest.mark.parametrize("duplicate", [True, False])
    def test_changed_index_does_not_produce_final_receipt(self, duplicate):
        entries = self.registry[pin("7")]["manifests"]
        if duplicate:
            entries.append(copy.deepcopy(entries[-1]))
        else:
            entries[0]["digest"] = pin("f")
        with pytest.raises(ValueError, match=r"duplicate|changed"):
            self.publish()
        assert not list(self.receipts.iterdir())
        assert "digest" not in self.outputs
