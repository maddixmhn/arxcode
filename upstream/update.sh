#!/usr/bin/env bash
# Moves every project in projects.tsv to its newest release, or its newest commit if it has no releases.
# Writes pins.tsv and README.md. Downloads no project code.
set -euo pipefail
cd "$(dirname "$0")"
work=$(mktemp -d); trap 'rm -r "$work"' EXIT
touch pins.tsv
one() { # name repo use
  local branch lic arch tag sha old mark=""
  old=$(awk -F'\t' -v n="$1" '$1==n' pins.tsv)
  if ! IFS=$'\t' read -r branch lic arch < <(gh api "repos/$2" -q '[.default_branch, (.license.spdx_id // "none"), (.archived|tostring)] | @tsv' 2>/dev/null) || [ -z "$branch" ]; then
    [ -z "$old" ] || printf '%s\n' "$old" > "$work/$1.pin"
    printf '| %s | [%s](https://github.com/%s) | %s | ? | %s | could not be read |\n' "$1" "$2" "$2" "$3" "$(cut -f3 <<< "$old")" > "$work/$1.row"; return 0
  fi
  tag=$(gh api "repos/$2/releases/latest" -q .tag_name 2>/dev/null) || tag=""
  sha=$(gh api "repos/$2/commits/${tag:-$branch}" -q .sha)
  [ -z "$old" ] || [ "$(cut -f4 <<< "$old")" = "$sha" ] || mark="updated"
  [ "$arch" = false ] || mark="$mark archived"
  printf '%s\t%s\t%s\t%s\n' "$1" "$2" "${tag:-${sha:0:8}}" "$sha" > "$work/$1.pin"
  printf '| %s | [%s](https://github.com/%s) | %s | %s | %s | %s |\n' "$1" "$2" "$2" "$3" "$lic" "${tag:-${sha:0:8}}" "$mark" > "$work/$1.row"
}
jobs=(); while IFS=$'\t' read -r name repo use; do one "$name" "$repo" "$use" & jobs+=($!); done < projects.tsv
for j in "${jobs[@]}"; do wait "$j"; done
: > "$work/pins"; : > "$work/rows"
while IFS=$'\t' read -r name _; do [ ! -f "$work/$name.pin" ] || cat "$work/$name.pin" >> "$work/pins"; cat "$work/$name.row" >> "$work/rows"; done < projects.tsv
cp "$work/pins" pins.tsv
{ cat <<'T'
# Upstream projects

The open-source projects this one builds on, pinned to exact versions. No forks and no copies.

- Get one: `./get.sh NAME` puts it in `src/NAME`, which git ignores
- Add or remove one: edit `projects.tsv`, then run `./update.sh`
- A workflow runs `update.sh` once a month and commits the new versions. It installs and deploys nothing.

| Name | Project | Use | Licence | Version | Last run |
|---|---|---|---|---|---|
T
cat "$work/rows"; } > README.md
