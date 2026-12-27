#!/bin/sh
set -eu
umask 077
cd "$(dirname "$0")/../../.."
git rev-parse --verify HEAD >/dev/null
out=deploy/cloud/preview.tar.gz
tmp=$(mktemp "$out.XXXXXXXX")
trap 'rm -f "$tmp"' EXIT
git archive --format=tar.gz --output="$tmp" HEAD -- \
    deploy/helm deploy/cloud/preview deploy/cloud/locks \
    deploy/cloud/product.json deploy/cloud/run.py \
    ':(exclude,glob)**/values-production.yaml' \
    ':(exclude,glob)**/*.pem' ':(exclude,glob)**/*.key' \
    ':(exclude,glob)**/.env*' ':(exclude,glob)**/*kubeconfig*'
mv "$tmp" "$out"
printf 'Prepared %s from commit ' "$out"
git rev-parse --short HEAD
