#!/usr/bin/env bash
set -euo pipefail
umask 077
chart=$1
case "$(uname -m)" in
  x86_64)
    arch=amd64
    helm_hash=ceb5ab7ba9f8e973a79c23fe68b5932dbf4f943cb2de0679aaf54e68794a9ffd
    tofu_hash=0d0db2d476be176904cb4f3052560ee9ca2c85cf6c8d707186988ffd4ef18bea
    terraform_hash=c020da3e2b9e6ab1484119034bfe4233aa2b1669fc10e2455edded020ccd0510
    ;;
  aarch64)
    arch=arm64
    helm_hash=1206981b10ab2ec836a94c9b9041712baf465d58bf89841d57366d4e04c80e7d
    tofu_hash=fe9bfdd04b2dc8cd54ed840f19a8fb0fdd174f7a16f174a281c03f1bfaeb23f7
    terraform_hash=f776c79bfd8ab9c2ddef36a2a2c27b8b44f9cd0ab56f7e6ce1e39e5884a985db
    ;;
  *) echo "Choose an amd64 or arm64 guest." >&2; exit 1 ;;
esac

lab="$HOME/.local/share/resana-lab"
mkdir -p "$lab"/{bin,downloads,plugins,projects}
build=$(mktemp -d "$lab/projects/review.XXXXXXXX")
trap 'rm -f "$lab"/downloads/*.partial' EXIT
cd "$lab/downloads"
fetch() {
  local name=$1 checksum=$2 url=$3
  if [[ ! -s "$name" ]] || ! echo "$checksum  $name" | sha256sum -c --status; then
    curl --proto '=https' --proto-redir '=https' -fsSL --retry 2 --max-time 420 "$url" -o "$name.partial"
    echo "$checksum  $name.partial" | sha256sum -c -
    mv "$name.partial" "$name"
  fi
}
fetch helm.tgz "$helm_hash" "https://get.helm.sh/helm-v3.22.2-linux-$arch.tar.gz"
fetch tofu.zip "$tofu_hash" "https://github.com/opentofu/opentofu/releases/download/v1.13.14/tofu_1.13.14_linux_$arch.zip"
fetch terraform.zip "$terraform_hash" "https://releases.hashicorp.com/terraform/1.17.3/terraform_1.17.3_linux_$arch.zip"
tar -xzOf helm.tgz "linux-$arch/helm" >"$lab/bin/helm"
python3 - "$lab/bin" <<'PY'
import pathlib, shutil, sys, zipfile
for tool in ("tofu", "terraform"):
    with zipfile.ZipFile(tool+".zip") as archive, archive.open(tool) as source:
        with (pathlib.Path(sys.argv[1])/tool).open("wb") as destination:
            shutil.copyfileobj(source, destination)
PY
chmod 700 "$lab/bin"/{helm,tofu,terraform}
tar -xzf "$HOME/resana-preview.tar.gz" --no-same-owner -C "$build"
cd "$build"
test -f "deploy/helm/$chart/Chart.yaml"
test "$(python3 -c 'import json;print(json.load(open("deploy/cloud/product.json"))["chart"])')" = "$chart"
export PATH="$lab/bin:$PATH" TF_PLUGIN_CACHE_DIR="$lab/plugins" CHECKPOINT_DISABLE=1
export GOMAXPROCS=1
helm version --short
for engine in tofu terraform; do
  "$engine" version
  python3 deploy/cloud/run.py preview "$engine"
done
ln -sfnT "$build" "$lab/current"
printf 'Chart ready at %s/current\n' "$lab"
