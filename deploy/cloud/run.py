from __future__ import annotations

import argparse
import collections
import json
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

CLOUD = Path(__file__).resolve().parent
HELM = CLOUD.parent / "helm"
ROOT = CLOUD.parent.parent
PRODUCT = json.loads((CLOUD / "product.json").read_text(encoding="utf-8"))
CHART = PRODUCT["chart"]
DNS = re.compile(r"[a-z0-9](?:[-a-z0-9]{0,61}[a-z0-9])?")
KIND = re.compile(r"(?m)^kind: +([a-zA-Z0-9.-]+)\s*$")


def label(value: str) -> str:
    if not DNS.fullmatch(value):
        raise argparse.ArgumentTypeError("Use a lowercase DNS label, up to 63 characters.")
    return value


def kubernetes_version(value: str) -> str:
    if not re.fullmatch(r"1\.[0-9]{1,2}\.[0-9]{1,3}", value):
        raise argparse.ArgumentTypeError("Choose a Kubernetes version such as 1.35.0.")
    return value


def private_file(value: str) -> Path:
    path = Path(value).expanduser().resolve()
    if path.is_relative_to(ROOT) or not path.is_file() or not path.stat().st_size:
        raise argparse.ArgumentTypeError("Choose a nonempty file outside the checkout.")
    return path


def execute(args: list[str], cwd: Path, env: dict[str, str]) -> str:
    processes = {
        "helm": {"lint", "template"},
        "terraform": {"init", "validate", "plan", "show"},
        "tofu": {"init", "validate", "plan", "show"},
    }
    if args[1] not in processes.get(args[0], set()):
        raise SystemExit("Unknown preview operation.")
    if shutil.which(args[0], path=env.get("PATH")) is None:
        raise SystemExit(f"Install {args[0]} before continuing.")
    result = subprocess.run(  # noqa: S603
        args,
        cwd=cwd,
        env=env,
        text=True,
        capture_output=True,
        check=False,
        timeout=240,
    )
    if result.returncode:
        messages = {
            "lint": "Check values, dependencies, image pins and required Secret names.",
            "template": "Check the chart dependencies and target Kubernetes version.",
            "init": "Check registry access, CLI version and provider lock for this platform.",
        }
        hint = messages.get(args[1], "Inspect the stage with the same CLI and configuration.")
        raise SystemExit(f"{args[0]} {args[1]} failed. " + hint)
    return result.stdout


def assemble(folder: Path, args: argparse.Namespace, *, release: bool) -> dict[str, str]:
    if not DNS.fullmatch(CHART) or not (HELM / CHART / "Chart.yaml").is_file():
        raise SystemExit("The matching product chart is missing.")
    chart = folder / "chart"
    for source in [HELM / CHART] + ([HELM / "resana-service"] if PRODUCT["local"] else []):
        if source.is_symlink() or any(p.is_symlink() for p in source.rglob("*")):
            raise SystemExit("Resolve symbolic links before staging the chart.")
    ignore = shutil.ignore_patterns(".DS_Store", "*.tmp", ".git", "._*")
    if PRODUCT["local"]:
        shutil.copytree(
            HELM / CHART, chart, ignore=shutil.ignore_patterns("charts", ".DS_Store", "._*")
        )
        shutil.copytree(HELM / "resana-service", chart / "charts/resana-service", ignore=ignore)
    else:
        shutil.copytree(HELM / CHART, chart, ignore=ignore)
    values = folder / "values.yaml"
    if args.values:
        content = [
            line.strip()
            for line in args.values.read_text(encoding="utf-8").splitlines()
            if line.strip() and not line.lstrip().startswith("#")
        ]
        if release and not any(item not in {"---", "...", "null", "{}"} for item in content):
            raise SystemExit("Provide complete release values with references to existing Secrets.")
        shutil.copyfile(args.values, values)
    elif CHART == "resana-core":
        shutil.copyfile(chart / "ci/minimal-values.yaml", values)
    else:
        values.write_text("{}\n", encoding="utf-8")
    target = {"chart": CHART, "namespace": args.namespace, "kube_version": args.kube_version}
    if release:
        if (
            not args.context.strip()
            or args.context != args.context.strip()
            or not args.context.isprintable()
        ):
            raise SystemExit("Provide the exact Kubernetes context name.")
        target.update(context=args.context, kubeconfig=str(args.kubeconfig))
        state = {
            "namespace": args.state_namespace,
            "secret_suffix": f"{CHART}-{args.namespace}",
            "config_context": args.context,
            "config_path": str(args.kubeconfig),
        }
        lines = []
        for name, setting in state.items():
            literal = json.dumps(setting, ensure_ascii=False)
            for marker in ("$", "%"):
                literal = literal.replace(marker + "{", marker * 2 + "{")
            lines.append(f"{name} = {literal}\n")
        (folder / "state.hcl").write_text("".join(lines), encoding="utf-8")
    (folder / "target.json").write_text(json.dumps(target, indent=2) + "\n", encoding="utf-8")
    root = "release" if release else "preview"
    shutil.copyfile(CLOUD / root / "main.tf", folder / "main.tf")
    shutil.copyfile(CLOUD / "locks" / (args.engine + ".hcl"), folder / ".terraform.lock.hcl")
    env = {
        k: v
        for k, v in os.environ.items()
        if not k.startswith(("KUBE", "HELM_", "TF_", "TOFU_"))
        or k in {"TF_CLI_CONFIG_FILE", "TF_PLUGIN_CACHE_DIR", "TOFU_CLI_CONFIG_FILE"}
    }
    env.update(TF_INPUT="0", TF_IN_AUTOMATION="1", CHECKPOINT_DISABLE="1", KUBECONFIG=os.devnull)
    return env


def inventory(folder: Path, env: dict[str, str], ns: str, version: str) -> dict:
    flags = ["--namespace", ns, "--kube-version", version, "-f", "values.yaml"]
    execute(["helm", "lint", "chart", *flags], folder, env)
    manifest = execute(
        ["helm", "template", CHART, "chart", "--include-crds", "--skip-tests", *flags], folder, env
    )
    kinds = collections.Counter(KIND.findall(manifest))
    if not any(kinds[k] for k in ("Deployment", "StatefulSet", "Rollout")):
        raise SystemExit("No application workload was rendered.")
    return {"chart": CHART, "namespace": ns, "total": sum(kinds.values()), "kinds": dict(kinds)}


def check(folder: Path, args: argparse.Namespace, *, release: bool) -> None:
    env = assemble(folder, args, release=release)
    baseline = inventory(folder, env, args.namespace, args.kube_version)
    cli = args.engine
    execute(
        [cli, "init", "-backend=false", "-input=false", "-lockfile=readonly", "-no-color"],
        folder,
        env,
    )
    execute([cli, "validate", "-no-color"], folder, env)
    if release:
        shutil.rmtree(folder / ".terraform", ignore_errors=True)
    else:
        execute(
            [cli, "plan", "-refresh=false", "-input=false", "-no-color", "-out=preview.bin"],
            folder,
            env,
        )
        change = json.loads(execute([cli, "show", "-json", "preview.bin"], folder, env))
        output = change["planned_values"]["outputs"]["inventory"]["value"]
        if change.get("resource_changes") or output != baseline:
            raise SystemExit(
                "The plan differs from Helm. Check workload switches and provider versions."
            )
    print(
        json.dumps(
            {"engine": cli, "mode": args.action, "kube_version": args.kube_version, **baseline},
            sort_keys=True,
        )
    )


def stage(args: argparse.Namespace) -> None:
    if args.namespace == args.state_namespace:
        raise SystemExit("Use separate namespaces for the application and remote state.")
    folder = args.output.expanduser().resolve()
    if (
        args.output.is_symlink()
        or folder.is_relative_to(ROOT)
        or folder.exists()
        or not folder.parent.is_dir()
    ):
        raise SystemExit(
            "Choose a new stage outside the repository with an existing parent directory."
        )
    with tempfile.TemporaryDirectory(prefix=".resana-", dir=folder.parent) as private:
        target = Path(private) / "stage"
        target.mkdir(mode=0o700)
        check(target, args, release=True)
        target.rename(folder)
    print("Review the target, backend and rendered settings in", folder)
    print("The stage has not connected to a Kubernetes cluster.")


def flux(args: argparse.Namespace) -> None:
    manifest = {
        "apiVersion": "helm.toolkit.fluxcd.io/v2",
        "kind": "HelmRelease",
        "metadata": {"name": CHART, "namespace": args.namespace},
        "spec": {
            "suspend": True,
            "releaseName": CHART,
            "targetNamespace": args.namespace,
            "storageNamespace": args.namespace,
            "serviceAccountName": args.service_account,
            "interval": "10m",
            "timeout": "15m",
            "maxHistory": 10,
            "chart": {
                "spec": {
                    "chart": "./deploy/helm/" + CHART,
                    "reconcileStrategy": "Revision",
                    "sourceRef": {"kind": "GitRepository", "name": args.source},
                    "interval": "5m",
                }
            },
            "install": {"createNamespace": False, "disableTakeOwnership": True},
            "upgrade": {
                "cleanupOnFail": True,
                "disableTakeOwnership": True,
                "remediation": {"retries": 1, "strategy": "rollback"},
            },
            "valuesFrom": [{"kind": "Secret", "name": args.values_ref, "valuesKey": "values.yaml"}],
        },
    }
    content = json.dumps(manifest, indent=2)
    if args.output is None:
        print(content)
        return

    # Publish the complete file in one step. A hard link cannot replace a file or
    # a dangling symlink, even when two processes choose the same destination.
    try:
        target = args.output.expanduser()
        with tempfile.TemporaryDirectory(prefix=".resana-flux-", dir=target.parent) as folder:
            ready = Path(folder) / "manifest.json"
            ready.write_text(content + "\n", encoding="utf-8")
            ready.chmod(0o600)
            target.hardlink_to(ready)
    except FileExistsError:
        raise SystemExit("Output already exists. Choose a new manifest filename.") from None
    except RuntimeError:
        raise SystemExit("Choose an output path with a known home directory.") from None
    except OSError:
        raise SystemExit("Choose a writable directory that supports hard links.") from None


def main() -> None:
    os.umask(0o077)
    cli = argparse.ArgumentParser(
        description="Preview one product, stage its release or create a Flux HelmRelease."
    )
    commands = cli.add_subparsers(dest="action", required=True)
    preview = commands.add_parser(
        "preview", help="Compare a local Helm render with an infrastructure plan"
    )
    release = commands.add_parser(
        "prepare", help="Build an isolated deployment root for a reviewed release"
    )
    gitops = commands.add_parser("flux", help="Create a suspended Flux v2 resource as JSON")
    for command in (preview, release, gitops):
        command.add_argument(
            "--namespace", type=label, required=command is not preview, default="resana"
        )
    for command in (preview, release):
        command.add_argument("engine", choices=("tofu", "terraform"))
        command.add_argument("--kube-version", type=kubernetes_version, default="1.35.0")
        command.add_argument("--values", type=private_file, required=command is release)
    release.add_argument("--output", required=True, type=Path)
    release.add_argument("--context", required=True)
    release.add_argument("--kubeconfig", required=True, type=private_file)
    release.add_argument("--state-namespace", required=True, type=label)
    gitops.add_argument("--source", type=label, required=True)
    gitops.add_argument(
        "--values-ref",
        "--values-secret",
        dest="values_ref",
        type=label,
        required=True,
        metavar="SECRET_NAME",
        help="Kubernetes Secret name only. This command never reads or logs credentials.",
    )
    gitops.add_argument("--service-account", type=label, required=True)
    gitops.add_argument(
        "--output",
        type=Path,
        metavar="FILE",
        help="Create a new private manifest (0600) without overwriting. Omit to print JSON.",
    )
    args = cli.parse_args()
    if args.action == "flux":
        flux(args)
    elif args.action == "prepare":
        stage(args)
    else:
        with tempfile.TemporaryDirectory(prefix="resana-preview-") as work:
            check(Path(work), args, release=False)


if __name__ == "__main__":
    main()
