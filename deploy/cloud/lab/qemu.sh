#!/usr/bin/env bash
# vagrant-qemu 0.8.0 uses ssh_host for the client. Restrict the guest's
# only TCP forward to loopback on the host as well.
set -euo pipefail
args=()
bound=0
for arg in "$@"; do
  if [[ "$arg" =~ ^user,id=net0,hostfwd=tcp::([0-9]+)-:22$ ]]; then
    arg="user,id=net0,hostfwd=tcp:127.0.0.1:${BASH_REMATCH[1]}-:22"
    bound=$((bound + 1))
  elif [[ "$arg" == *hostfwd=* ]]; then
    echo "Unexpected network forward. Check the vagrant-qemu version." >&2
    exit 2
  fi
  args+=("$arg")
done
if [[ $bound != 1 ]]; then
  echo "Expected a single local SSH port from vagrant-qemu 0.8.0." >&2
  exit 2
fi
exec qemu-system-x86_64 "${args[@]}"
