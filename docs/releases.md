# Verify a Vitrin release

Use this guide to decide whether the Vitrin chart and its 2 images belong to the commit you reviewed. An image tag alone cannot answer that question.

[Product guide](guide/en/index.md) · [Install and recover](guide/en/deployment.md) · [CI](../.github/workflows/ci.yml) · [Release workflow](../.github/workflows/release.yml) · [Image inventory](../.github/release.json)

```mermaid
flowchart LR
  T["Reviewed Git commit"] --> G{"CI passes?"}
  G -->|No| X["Stop and inspect logs"]
  G -->|Yes| B["Build 2 images for amd64 and arm64"]
  B --> I["Sign image digests"]
  I --> H["Pin and render vitrin"]
  H --> O["Push, pull and compare the OCI chart"]
  O --> R["Sign checksums and download release assets"]
  R --> V["Verify before rollout"]
```

## What starts a release

A pull request or a review branch runs a preview. Its local Helm package carries synthetic digests and `preview: true`. It proves that the chart renders and the image references fit together. Discard that package after the check.

The publishing job waits for the required CI jobs. A release tag like `v1.2.3` or `v1.2.3-rc.1` must resolve to the exact commit under test. The chart version and image tags omit the leading `v`. A prerelease stays off the latest release pointer.

The release workflow starts from CI on a version tag. A regular push to main runs checks only.

> [!IMPORTANT]
> Protect release tags and the main branch. Allow GitHub Actions to write repository releases and packages and obtain an OIDC token. Existing GHCR packages must permit writes by this repository. Keyless signing records the workflow identity and artifact digest in a public transparency log. Review that disclosure before publishing a private project.

## Where artifacts go

The chart repository is `oci://ghcr.io/resana-ai/charts/vitrin`. Each target gets an image index for Linux on AMD64 and ARM64, with build provenance and a software bill of materials.

- `api` → `ghcr.io/resana-ai/vitrin/api`
- `web` → `ghcr.io/resana-ai/vitrin/web`

The GitHub release contains `vitrin-<version>.tgz`, `images.json`, `chart-oci.txt`, `checksums.sha256` and the signature bundle `checksums.sigstore.json`. It also includes `openapi.json` and `event-schemas.tar.gz`.

## Rehearse without publishing

Run this from the repository root with Bash, Python 3.13, Docker Buildx, Helm 3 and Git. A clean checkout supplies all chart sources. The driver asks Buildx to print the build graph. It does not push any images or contact a Kubernetes cluster.

```bash
set -euo pipefail
work="$(mktemp -d)"
python3 -m venv "$work/env"
"$work/env/bin/python" -m pip install PyYAML==6.0.3
export GITHUB_REPOSITORY=resana-ai/vitrin
export GITHUB_SHA="$(git rev-parse HEAD)"
"$work/env/bin/python" .github/scripts/release.py preview --out "$work/preview"
(cd "$work/preview" && sha256sum --check checksums.sha256)
```

## Check a published build

Start with a clean clone and fetch the protected tag. Use a Linux shell with Git, GitHub CLI, jq, Cosign, Helm, Docker Buildx and GNU coreutils. Sign in to GitHub and GHCR if private. Choose the tag from the successful release run. The workflow identity must match the tag.

```bash
set -euo pipefail
repo=resana-ai/vitrin
read -r -p "Verified release tag (including v) " tag
[[ "$tag" =~ ^v[0-9]+\.[0-9]+\.[0-9]+(-[A-Za-z0-9.-]+)?$ ]]
sha="$(git rev-parse --verify "refs/tags/$tag^{commit}")"
version=${tag#v}
ref="refs/tags/$tag"
issuer="https://token.actions.githubusercontent.com"
identity="https://github.com/$repo/.github/workflows/release.yml@$ref"
dest="$(mktemp -d)"
gh release download "$tag" --repo "$repo" --dir "$dest" --pattern '*'
cd "$dest"
cosign verify-blob --bundle checksums.sigstore.json \
  --certificate-identity "$identity" --certificate-oidc-issuer "$issuer" checksums.sha256
sha256sum --check checksums.sha256
jq -e --arg sha "$sha" --arg ver "$version" '
  .revision == $sha and .version == $ver and .preview == false and
  .chart == "vitrin" and (.images | length == 2) and
  all(.images[]; .revision == $sha and .version == $ver and .preview == false)
' images.json
```

Keep the same shell. Verify the chart and each image at its recorded digest. Pull the versioned chart separately to catch a moved tag.

```bash
chart="$(cat chart-oci.txt)"
[[ "$chart" == "ghcr.io/resana-ai/charts/vitrin@sha256:"* ]]
cosign verify --certificate-identity "$identity" --certificate-oidc-issuer "$issuer" "$chart"
mkdir retrieved
helm pull oci://ghcr.io/resana-ai/charts/vitrin --version "$version" --destination retrieved
cmp "vitrin-$version.tgz" "retrieved/vitrin-$version.tgz"
jq -r '.images[] | .repository + "@" + .digest' images.json > images.txt
while IFS= read -r image; do
  cosign verify --certificate-identity "$identity" --certificate-oidc-issuer "$issuer" "$image"
  docker buildx imagetools inspect "$image"
done < images.txt
```

> [!CAUTION]
> Stop if a digest, signer, chart version or commit differs. Keep the last verified release. A partial upload can leave some packages in GHCR after a failed workflow.

## Before rollout

Review the [Kubernetes procedure](guide/en/deployment.md#deploy-kubernetes) with the environment owner. Render the downloaded archive with the target values, check Secret references and compare every workload image with `images.json`. Use one release owner for Helm, Ansible, OpenTofu, Terraform or Flux. After deployment, verify a real Vitrin workflow with a test account.

Publishing leaves running environments untouched. Keep the previous chart, values and digests available for rollback.

For a private repository, enable `RESANA_GITHUB_ATTESTATIONS` only if the repository can produce GitHub attestations. Cosign verification applies independently.
