#!/usr/bin/env bash
# ./get.sh NAME: fetches one pinned project into src/NAME, exactly the commit in pins.tsv.
set -euo pipefail
cd "$(dirname "$0")"
IFS=$'\t' read -r name repo version sha < <(awk -F'\t' -v n="${1:?name}" '$1==n' pins.tsv) || { echo "No project called $1 in pins.tsv" >&2; exit 1; }
git init -q "src/$name"; cd "src/$name"
git fetch -q --depth 1 "https://github.com/$repo.git" "$sha"; git checkout -q --detach FETCH_HEAD
echo "$name $version in upstream/src/$name"
