#!/usr/bin/env bash
# Exercise the image addressed by the immutable receipt on its native runner.
# The standalone server and its probe communicate only over container loopback.
set +x
set -euo pipefail
: "${COMPONENT:?missing application name}" "${ARCH:?missing architecture}"
[[ "$ARCH" == amd64 || "$ARCH" == arm64 ]]
case "$COMPONENT" in
  web) ;;
  *) echo "Unknown web application" >&2; exit 1 ;;
esac
if [[ $# == 1 && "$1" == --built ]]; then
  [[ "${GITHUB_SHA:-}" =~ ^[0-9a-f]{40}$ ]]
  image="ci/$COMPONENT:$GITHUB_SHA"
else
  [[ $# == 0 && "${REFERENCE:-}" =~ ^ghcr\.io/[a-z0-9./_-]+@sha256:[0-9a-f]{64}$ ]]
  image="$REFERENCE"
  docker pull --platform "linux/$ARCH" "$image"
fi

start() {
  local opts=(--env ENVIRONMENT=production)
  local url="https://vitrin.example.invalid"
  SESSION_SECRET=$(openssl rand -hex 32)
  export SESSION_SECRET
  opts+=(--env "APP_URL=$url" --env SESSION_SECRET)
  # Satisfy the product startup contract without contacting a provider.
  opts+=(--env OIDC_ISSUER=https://core.example.invalid --env API_INTERNAL_URL=https://api.example.invalid)
  docker run -d --pull=never --network none --platform "linux/$ARCH" "${opts[@]}" "$image"
}
container=$(start)
trap 'docker rm -f "$container" >/dev/null' EXIT
if docker exec -i -e "EXPECTED_ARCH=$ARCH" "$container" node - <<'NODE'
const assert = require("node:assert/strict");
const { setTimeout: pause } = require("node:timers/promises");

async function check() {
  assert.equal(process.env.ENVIRONMENT, "production");
  assert.equal(process.arch, process.env.EXPECTED_ARCH === "arm64" ? "arm64" : "x64");
  const url = "http://127.0.0.1:3000/api/healthz";
  for (let attempt = 0; attempt < 45; attempt++) {
    const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(2500) }).catch(() => null);
    if (response) {
      assert.equal(response.status, 200);
      assert.equal((await response.json()).status, "ok");
      console.log("Native HTTP check passed on " + process.arch);
      return;
    }
    await pause(500);
  }
  throw new Error("Standalone server did not respond on loopback");
}
check().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
NODE
then
  exit 0
fi
docker inspect --format 'Standalone service {{.State.Status}} (exit {{.State.ExitCode}}, OOM {{.State.OOMKilled}})' "$container" >&2
exit 1
