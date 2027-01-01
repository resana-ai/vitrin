"""Build the GitHub release from the exact Bake targets and the vendored Helm chart.

Previewing never authenticates to a registry. Publishing accepts only image digests
from this repository, revision and tag. Run from the root of a clean checkout.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import tarfile
import tempfile
import time
from pathlib import Path
from typing import Any


def require(ok: bool, why: str) -> None:
    if not ok:
        raise ValueError(why)


def version_of(tag: str) -> str:
    """Only the SemVer subset that is also an unambiguous Docker and OCI tag."""
    number = r"(?:0|[1-9][0-9]*)"
    identifier = rf"(?:{number}|[0-9]*[A-Za-z-][0-9A-Za-z-]*)"
    version = rf"{number}\.{number}\.{number}(?:-{identifier}(?:\.{identifier})*)?"
    require(len(tag) <= 129 and re.fullmatch("v" + version, tag) is not None, "Invalid version tag")
    return tag[1:]


def capture(*args: str, env: dict[str, str] | None = None) -> str:
    result = subprocess.run(  # noqa: S603 - fixed tools with argument vectors only
        args, stdout=subprocess.PIPE, text=True, env=env
    )
    if result.returncode:
        if args[:2] == ("helm", "lint"):
            raise RuntimeError(result.stdout.strip())
        result.check_returncode()
    return result.stdout


def read_index(reference: str) -> str:
    """Allow GHCR time to serve a newly pushed index at the original digest."""
    command = ("docker", "buildx", "imagetools", "inspect", "--raw", reference)
    for delay in (2, 4, 8, 16, 30):
        try:
            return capture(*command)
        except subprocess.CalledProcessError:
            print(f"Image index unavailable. Retrying the same digest in {delay}s.", flush=True)
            time.sleep(delay)
    return capture(*command)


def write_json(path: Path, data: Any) -> None:
    path.write_text(json.dumps(data, indent=2, sort_keys=True) + "\n", encoding="utf-8")


def output(name: str, value: str) -> None:
    require("\n" not in value and "\r" not in value, "Expected one output line")
    if destination := os.getenv("GITHUB_OUTPUT"):
        with Path(destination).open("a", encoding="utf-8") as stream:
            print(f"{name}={value}", file=stream)
    else:
        print(f"{name}={value}")


def digest_of(value: str) -> str:
    require(re.fullmatch(r"sha256:[a-f0-9]{64}", value) is not None, "Invalid image digest")
    return value


def routed_name(root: str, chart: str, target: str) -> str:
    if chart == "resana-core":
        return root
    if chart == "ahanroba" and target == "core":
        return root + "/resana-core"
    return f"{root}/{target}"


def bake_command() -> list[str]:
    return [os.environ["BUILDX"], "bake"] if os.getenv("BUILDX") else ["docker", "buildx", "bake"]


def bake_attributes(value: str | dict[str, Any]) -> dict[str, Any]:
    """Read either representation of Buildx attestation and exporter attributes."""
    if isinstance(value, str):
        return dict(part.split("=", 1) for part in value.split(","))
    return value


IndexMembers = dict[str, tuple[str, frozenset[str]]]


def members(image: str, digest: str, expected: set[str]) -> IndexMembers:
    """Validate BuildKit's runnable descriptors and their attached attestations."""
    data = json.loads(read_index(f"{image}@{digest_of(digest)}"))
    images: dict[str, str] = {}
    proofs: dict[str, set[str]] = {}
    for entry in data["manifests"]:
        platform = entry["platform"]
        child = digest_of(entry["digest"])
        if platform["os"] == "linux":
            arch = platform["architecture"]
            require(arch in expected and arch not in images, "Unexpected or duplicate platform")
            images[arch] = child
        else:
            meta = entry["annotations"]
            require(
                platform["os"] == platform["architecture"] == "unknown"
                and meta["vnd.docker.reference.type"] == "attestation-manifest",
                "Unexpected image descriptor",
            )
            subject = digest_of(meta["vnd.docker.reference.digest"])
            proofs.setdefault(subject, set()).add(child)
    require(set(images) == expected, "Missing platform")
    require(len(set(images.values())) == len(expected), "Duplicate platform digest")
    require(set(proofs) == set(images.values()), "Missing or orphaned attestation")
    return {arch: (child, frozenset(proofs[child])) for arch, child in images.items()}


class Release:
    def __init__(self, tag: str, *, preview: bool) -> None:
        self.tag = tag
        self.version = version_of(tag)
        self.preview = preview
        repo = os.environ["GITHUB_REPOSITORY"].lower()
        require(
            re.fullmatch(r"[a-z0-9][a-z0-9-]*/[a-z0-9][a-z0-9._-]*", repo) is not None,
            "Invalid repository",
        )
        self.repo = repo
        self.sha = os.environ["GITHUB_SHA"]
        require(re.fullmatch(r"[0-9a-f]{40}", self.sha) is not None, "Expected a Git commit")
        self.owner = repo.split("/", 1)[0]
        self.config = json.loads(Path("deploy/cloud/product.json").read_text())
        self.chart = self.config["chart"]
        require(re.fullmatch("[a-z][a-z0-9-]*", self.chart) is not None, "Invalid chart name")
        settings = json.loads(Path(".github/release.json").read_text())
        require(settings["chart"] == self.chart, "Release chart mismatch")
        self.targets: list[str] = settings["images"]
        require(
            bool(self.targets) and len(set(self.targets)) == len(self.targets),
            "Invalid target inventory",
        )
        require(
            all(re.fullmatch("[a-z][a-z0-9-]*", name) for name in self.targets),
            "Invalid image target",
        )
        self.contract = settings.get("openapi")
        path = repo if settings["use_repository_name"] else f"{self.owner}/{self.chart}"
        self.registry = f"ghcr.io/{path}"
        self.env = dict(
            os.environ,
            REGISTRY=self.registry,
            NATIVE_BY_DIGEST="false",
            VERSION=self.version,
            TAG=self.version,
            REVISION=self.sha,
        )
        self.source = "https://github.com/" + self.repo

    def image(self, target: str) -> str:
        require(target in self.targets, "Unknown image target")
        return routed_name(self.registry, self.chart, target)

    def verify_checkout(self) -> None:
        require(not self.preview, "A preview cannot be published")
        require(os.environ.get("GITHUB_EVENT_NAME") == "push", "A release requires a push event")
        ref = os.environ.get("GITHUB_REF")
        require(
            ref in {"refs/heads/main", "refs/tags/" + self.tag},
            "Push does not match the requested release",
        )
        for rev in ("HEAD", f"refs/tags/{self.tag}^{{commit}}"):
            require(
                capture("git", "rev-parse", "--verify", rev).strip() == self.sha,
                "Tag must match the tested commit",
            )

    def bake(self, target: str | None = None, *, by_digest: bool = False) -> list[str]:
        args = [*bake_command(), "--file", "docker-bake.hcl"]
        for name in self.targets if target is None else [target]:
            for key, value in (
                ("tags", self.image(name) + ":" + self.version),
                ("labels.org.opencontainers.image.source", self.source),
                ("labels.org.opencontainers.image.revision", self.sha),
                ("labels.org.opencontainers.image.version", self.version),
            ):
                if key != "tags" or not by_digest:
                    args += ["--set", f"{name}.{key}={value}"]
        return [*args, "--provenance=mode=max", "--sbom=true"]

    def plan(self) -> list[str]:
        plan = json.loads(capture(*self.bake(), "--print", env=self.env))
        require(
            set(plan["target"]) == set(self.targets),
            "Release inventory differs from the default Bake group",
        )
        next_targets: list[str] = []
        for name, target in plan["target"].items():
            expected = f"{self.image(name)}:{self.version}"
            require(
                target["tags"] == [expected], f"Unexpected tag or additional registry for {name}"
            )
            require(
                target["labels"]["org.opencontainers.image.source"] == self.source,
                "Wrong package link",
            )
            require(
                set(target["platforms"]) == {"linux/amd64", "linux/arm64"},
                f"Check platforms for {name}",
            )
            require(target.get("context", ".") == ".", "Expected a repository-root build")
            dockerfile = Path(target.get("dockerfile", "Dockerfile"))
            require(
                dockerfile.is_file() and dockerfile.resolve().is_relative_to(Path.cwd()),
                f"Missing {dockerfile}",
            )
            if dockerfile == Path("deploy/docker/next.Dockerfile"):
                next_targets.append(name)
        require(bool(next_targets), "Expected a native Next target")
        output("next_targets", json.dumps(sorted(next_targets), separators=(",", ":")))
        output("targets", json.dumps(self.targets, separators=(",", ":")))
        output("version", self.version)
        output("tag", self.tag)
        output("chart", self.chart)
        output("owner", self.owner)
        return next_targets

    def native_bake(self, target: str, arch: str) -> list[str]:
        return [
            *self.bake(target, by_digest=True),
            "--set",
            f"{target}.platform=linux/{arch}",
            "--set",
            f"{target}.output=type=image,name={self.image(target)},push-by-digest=true,"
            "name-canonical=true,push=true",
        ]

    def check_native_plan(self, target: str, arch: str) -> None:
        """Resolve the actual Bake file and fail before writing to a registry."""
        env = dict(self.env, NATIVE_BY_DIGEST="true")
        data = capture(*self.native_bake(target, arch), target, "--print", env=env)
        targets = json.loads(data)["target"]
        require(set(targets) == {target}, "Unexpected native Bake targets")
        row = targets[target]
        require(row["platforms"] == [f"linux/{arch}"], "Wrong native platform")
        require(not row.get("tags"), "A native build must not publish tags")
        require(row["dockerfile"] == "deploy/docker/next.Dockerfile", "Expected Next Dockerfile")
        labels = row["labels"]
        require(labels["org.opencontainers.image.source"] == self.source, "Wrong native source")
        require(labels["org.opencontainers.image.revision"] == self.sha, "Wrong native commit")
        require(labels["org.opencontainers.image.version"] == self.version, "Wrong native version")
        outputs = row["output"]
        require(len(outputs) == 1, "Expected one digest export")
        dest = bake_attributes(outputs[0])
        flags = ("push", "push-by-digest", "name-canonical")
        require(
            dest.get("type") == "image"
            and dest.get("name") == self.image(target)
            and all(str(dest.get(k)).lower() == "true" for k in flags),
            "Expected a digest-only export to the release repository",
        )
        proofs = {item["type"]: item for item in map(bake_attributes, row["attest"])}
        require(
            "sbom" in proofs and proofs.get("provenance", {}).get("mode") == "max",
            "Expected SPDX and full provenance in the native build",
        )
        for proof in proofs.values():
            require(str(proof.get("disabled", False)).lower() != "true", "Disabled attestation")

    def native(self, target: str, arch: str, folder: Path) -> None:
        self.verify_checkout()
        require(target in self.plan(), "Choose a Next image")
        machine = {"amd64": "x86_64", "arm64": "aarch64"}
        require(arch in machine and os.uname().machine == machine[arch], "Expected native runner")
        self.check_native_plan(target, arch)
        image = self.image(target)
        with tempfile.TemporaryDirectory() as td:
            metadata = Path(td) / "metadata.json"
            args = [*self.native_bake(target, arch), "--metadata-file", str(metadata), target]
            subprocess.run(  # noqa: S603 - checked Bake target, no shell
                args, check=True, env=dict(self.env, NATIVE_BY_DIGEST="true")
            )
            digest = digest_of(json.loads(metadata.read_text())[target]["containerimage.digest"])
        members(image, digest, {arch})
        record = {**self.record(target, digest), "arch": arch}
        write_json(folder / f"{target}-{arch}.json", record)
        output("reference", f"{image}@{digest}")

    def _merge_native(self, target: str, parts: Path) -> str:
        """Assemble the two immutable per-platform indexes, including their attestations."""
        image = self.image(target)
        arches = ("amd64", "arm64")
        require(
            {p.name for p in parts.iterdir()} == {f"{target}-{arch}.json" for arch in arches},
            "Expected exactly two platform receipts",
        )
        sources: list[str] = []
        expected: IndexMembers = {}
        for arch in arches:
            path = parts / f"{target}-{arch}.json"
            require(path.is_file() and not path.is_symlink(), "Invalid platform receipt")
            row = json.loads(path.read_text())
            digest = digest_of(row["digest"])
            require(row == {**self.record(target, digest), "arch": arch}, "Receipt mismatch")
            expected.update(members(image, digest, {arch}))
            predicates: set[str] = set()
            for proof in expected[arch][1]:
                manifest = json.loads(read_index(f"{image}@{proof}"))
                for layer in manifest["layers"]:
                    if layer["mediaType"] == "application/vnd.in-toto+json":
                        predicates.add(layer["annotations"]["in-toto.io/predicate-type"])
            require("https://spdx.dev/Document" in predicates, "Missing SPDX attestation")
            slsa = {"https://slsa.dev/provenance/v0.2", "https://slsa.dev/provenance/v1"}
            require(bool(predicates & slsa), "Missing build provenance")
            sources.append(f"{image}@{digest}")
        with tempfile.TemporaryDirectory() as td:
            metadata = Path(td) / "index.json"
            capture(
                "docker",
                "buildx",
                "imagetools",
                "create",
                "--metadata-file",
                str(metadata),
                "--tag",
                f"{image}:{self.version}",
                *sources,
            )
            index = json.loads(metadata.read_text())["containerimage.descriptor"]
            digest = digest_of(index["digest"])
        require(members(image, digest, set(arches)) == expected, "Registry changed index members")
        return digest

    def _build_image(self, target: str) -> str:
        image = self.image(target)
        with tempfile.TemporaryDirectory() as td:
            metadata = Path(td) / "metadata.json"
            subprocess.run(  # noqa: S603 - checked Bake target, no shell
                [*self.bake(target), "--push", "--metadata-file", str(metadata), target],
                check=True,
                env=self.env,
            )
            digest = digest_of(json.loads(metadata.read_text())[target]["containerimage.digest"])
        reference = f"{image}@{digest}"
        raw = read_index(reference)
        platforms = {
            item.get("platform", {}).get("architecture")
            for item in json.loads(raw)["manifests"]
            if item.get("platform", {}).get("os") == "linux"
        }
        require({"amd64", "arm64"} <= platforms, "Registry is missing a required architecture")
        return digest

    def publish_image(self, target: str, folder: Path, parts: Path) -> None:
        self.verify_checkout()
        native = self.plan()
        image = self.image(target)
        if target in native:
            digest = self._merge_native(target, parts)
        else:
            digest = self._build_image(target)
        write_json(folder / f"{target}.json", self.record(target, digest))
        output("image", image)
        output("digest", digest)

    def record(self, name: str, digest: str) -> dict[str, Any]:
        return {
            "target": name,
            "repository": self.image(name),
            "digest": digest_of(digest),
            "version": self.version,
            "revision": self.sha,
            "preview": self.preview,
        }

    def receipts(self, folder: Path) -> dict[str, dict[str, Any]]:
        if self.preview:
            return {
                name: self.record(
                    name, "sha256:" + hashlib.sha256(f"preview/{name}".encode()).hexdigest()
                )
                for name in self.targets
            }
        self.verify_checkout()
        expected = {f"{name}.json" for name in self.targets}
        require(
            {p.name for p in folder.iterdir()} == expected, "Missing or unexpected build receipt"
        )
        result = {}
        for name in self.targets:
            file = folder / f"{name}.json"
            require(file.is_file() and not file.is_symlink(), "Invalid receipt file")
            row = json.loads(file.read_text())
            require(row == self.record(name, row["digest"]), f"Receipt mismatch for {name}")
            result[name] = row
        return result

    def configure(self, values: dict[str, Any], records: dict[str, dict[str, Any]]) -> None:
        image = values["image"]
        image["requireDigests"] = True
        if self.chart == "resana-core":
            image.update(
                repository=self.registry, tag=self.version, digest=records["core"]["digest"]
            )
        elif self.chart == "tajrobe":
            values["global"]["imageRegistry"] = "ghcr.io/" + self.owner
            for workload, name in (("worker", "api"), ("api", "api"), ("web", "web")):
                values[workload]["image"].update(
                    repository=self.image(name), tag=self.version, digest=records[name]["digest"]
                )
        else:
            pins = {name: row["digest"] for name, row in records.items()}
            if self.chart == "ahanroba":
                pins.pop("core")
            image.update(
                registry="ghcr.io",
                repository=self.registry.removeprefix("ghcr.io/"),
                tag=self.version,
                digests=pins,
            )

    def chart_labels(self) -> dict[str, str]:
        return {
            "org.opencontainers.image.source": self.source,
            "org.opencontainers.image.revision": self.sha,
            "org.opencontainers.image.version": self.version,
            "org.opencontainers.image.url": f"{self.source}/releases/tag/{self.tag}",
        }

    def stage(self, dest: Path, records: dict[str, dict[str, Any]]) -> None:
        import yaml

        root = Path("deploy/helm")
        chart = root / self.chart
        service = root / "resana-service"
        for source in [chart, service] if self.config["local"] else [chart]:
            require(source.is_dir() and not source.is_symlink(), "Chart source is unavailable")
            require(not any(f.is_symlink() for f in source.rglob("*")), "Linked chart input")
        ignore = shutil.ignore_patterns(".DS_Store", "._*", ".git", "*.tmp")
        if self.config["local"]:
            shutil.copytree(
                chart, dest, ignore=shutil.ignore_patterns("charts", ".DS_Store", "._*")
            )
            shutil.copytree(service, dest / "charts/resana-service", ignore=ignore)
        else:
            shutil.copytree(chart, dest, ignore=ignore)
        meta = dest / "Chart.yaml"
        chart_data = yaml.safe_load(meta.read_text())
        labels = dict(chart_data.get("annotations") or {})
        labels.update(self.chart_labels())
        chart_data["annotations"] = labels
        meta.write_text(yaml.safe_dump(chart_data, sort_keys=False, allow_unicode=True))
        config = dest / "values.yaml"
        values = yaml.safe_load(config.read_text())
        self.configure(values, records)
        config.write_text(yaml.safe_dump(values, sort_keys=False, allow_unicode=True))

    def helm_flags(self) -> list[str]:
        args = ["--kube-version", "1.32.0"]
        if self.chart == "resana-core":
            args += ["--values", "deploy/helm/resana-core/ci/minimal-values.yaml"]
        return args

    def verify_package(self, package: Path, records: dict[str, dict[str, Any]]) -> int:
        import yaml

        with tarfile.open(package, "r:gz") as archive:
            metadata = archive.extractfile(f"{self.chart}/Chart.yaml")
            if metadata is None:
                raise ValueError("Missing packaged chart metadata")
            annotations = yaml.safe_load(metadata).get("annotations") or {}
            require(
                self.chart_labels().items() <= annotations.items(),
                "Chart origin does not match the release",
            )
        result = capture("helm", "template", self.chart, str(package), *self.helm_flags())
        expected = {row["repository"] + "@" + row["digest"] for row in records.values()}
        observed: set[str] = set()
        count = 0
        for obj in yaml.safe_load_all(result):
            if not obj or obj.get("kind") not in {
                "Deployment",
                "StatefulSet",
                "DaemonSet",
                "CronJob",
                "Job",
                "Pod",
            }:
                continue
            spec = obj["spec"]
            if obj["kind"] == "CronJob":
                spec = spec["jobTemplate"]["spec"]
            pod = spec if obj["kind"] == "Pod" else spec["template"]["spec"]
            count += 1
            for container in [*pod.get("initContainers", []), *pod["containers"]]:
                reference = container["image"]
                require(
                    reference in expected,
                    f"Unexpected image in {obj['metadata']['name']}: {reference}",
                )
                observed.add(reference)
        require(count > 0 and bool(observed), "No application workloads found in packaged chart")
        return count

    def contracts(self, dest: Path) -> None:
        if self.contract:
            path = Path(self.contract)
            require(
                path.resolve().is_relative_to(Path.cwd()) and path.is_file(), "API contract missing"
            )
            schema = json.loads(path.read_text())
            require(
                bool(schema.get("paths")) and "openapi" in schema,
                "Expected a complete OpenAPI contract",
            )
            shutil.copyfile(path, dest / "openapi.json")
        directory = Path("contracts/events")
        entries = sorted(directory.rglob("*.json"))
        if entries:
            with tarfile.open(dest / "event-schemas.tar.gz", "w:gz") as archive:
                for path in entries:
                    require(
                        path.resolve().is_relative_to(directory.resolve())
                        and not path.is_symlink(),
                        "Invalid event file",
                    )
                    json.loads(path.read_text())
                    archive.add(path, arcname=path.relative_to(directory), recursive=False)

    def package(self, dest: Path, receipts: Path) -> None:
        require(not any(dest.iterdir()), "Use an empty output directory")
        records = self.receipts(receipts)
        with tempfile.TemporaryDirectory() as td:
            chart = Path(td) / self.chart
            self.stage(chart, records)
            capture("helm", "lint", str(chart), *self.helm_flags())
            capture(
                "helm",
                "package",
                str(chart),
                "--version",
                self.version,
                "--app-version",
                self.version,
                "--destination",
                str(dest),
            )
        tarball = dest / f"{self.chart}-{self.version}.tgz"
        workloads = self.verify_package(tarball, records)
        write_json(
            dest / "images.json",
            {
                "chart": self.chart,
                "version": self.version,
                "revision": self.sha,
                "preview": self.preview,
                "images": records,
                "workloads": workloads,
            },
        )
        self.contracts(dest)
        checks = "".join(
            f"{hashlib.sha256(f.read_bytes()).hexdigest()}  {f.name}\n"
            for f in sorted(dest.iterdir())
        )
        (dest / "checksums.sha256").write_text(checks)
        print(f"{self.chart} {self.version} · {len(records)} images · {workloads} workloads")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["preview", "plan", "native", "build", "package"])
    parser.add_argument("--arch", choices=["amd64", "arm64"])
    parser.add_argument("--target")
    parser.add_argument("--out", type=Path, default=Path("dist"))
    parser.add_argument("--receipts", type=Path, default=Path("receipts"))
    args = parser.parse_args()
    preview = args.action == "preview"
    job = Release("v0.0.0-preview" if preview else os.environ["RELEASE_TAG"], preview=preview)
    if not preview:
        job.verify_checkout()
    if args.action in {"plan", "preview"}:
        next_targets = job.plan()
        if preview:
            for target in next_targets:
                for arch in ("amd64", "arm64"):
                    job.check_native_plan(target, arch)
    if args.action != "plan":
        args.out.mkdir(parents=True, exist_ok=True)
    if args.action == "native":
        require(bool(args.target) and bool(args.arch), "Choose a target and architecture")
        job.native(args.target, args.arch, args.out)
    if args.action == "build":
        require(bool(args.target), "Choose a target")
        job.publish_image(args.target, args.out, args.receipts)
    if args.action in {"package", "preview"}:
        job.package(args.out, args.receipts)


if __name__ == "__main__":
    main()
