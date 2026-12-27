#!/usr/bin/env bash
# Merges the newest release of the project we started from and keeps our changes.
# base.tsv: repository, commit we are on, version, folders we never take over (space separated).
# ./base-update.sh [report.md]   exit 0 up to date or merged cleanly (staged, not committed), 2 a person is needed (nothing changed)
set -euo pipefail
report=${1:-/dev/null}; case $report in /*) ;; *) report=$PWD/$report;; esac
cd "$(dirname "$0")"; here=$PWD; IFS=$'\t' read -r repo old was skip < base.tsv
version=$(gh api "repos/$repo/releases/latest" -q .tag_name); new=$(gh api "repos/$repo/commits/$version" -q .sha)
ahead=$(gh api "repos/$repo/compare/$old...$new" -q '"\(.status) \(.ahead_by)"')
case $ahead in ahead\ *|diverged\ *) ;; *) echo "Already at or past $repo $version." | tee "$report"; exit 0;; esac
cd "$(git rev-parse --show-toplevel)"
git fetch -q --depth 1 "https://github.com/$repo.git" "$old" "$new"
work=$(mktemp -d); trap 'rm -r "$work"' EXIT
export GIT_AUTHOR_NAME=merge GIT_AUTHOR_EMAIL=merge@localhost GIT_COMMITTER_NAME=merge GIT_COMMITTER_EMAIL=merge@localhost
side() { # version, name, parent: a throwaway commit without the folders we never take over
  GIT_INDEX_FILE=$work/$2 git read-tree "$1"
  for p in $skip; do GIT_INDEX_FILE=$work/$2 git rm -rfq --cached --ignore-unmatch -- "$p"; done
  GIT_INDEX_FILE=$work/$2 git write-tree | xargs -I{} git commit-tree {} ${3:+-p "$3"} -m "$2"
}
a=$(side "$old" old); b=$(side "$new" new "$a"); o=$(side HEAD ours "$a")
code=0; git merge-tree --write-tree --name-only --messages "$o" "$b" > "$work/out" || code=$?
[ $code -le 1 ] || { cat "$work/out" >&2; exit 1; }
tree=$(head -1 "$work/out"); sed -n '2,/^$/p' "$work/out" | sed '/^$/d' | sort -u > "$work/files"
if [ $code = 1 ]; then
  # Files we deleted on purpose stay deleted; only real disagreements need a person.
  while read -r f; do git cat-file -e "HEAD:$f" 2>/dev/null && echo "$f" || true; done < "$work/files" > "$work/real"
  if [ -s "$work/real" ]; then
    { echo "$repo $version is ${ahead#* } commits ahead of $was. Most of it merges by itself; $(wc -l < "$work/real" | tr -d ' ') files need a person:"; echo; head -150 "$work/real" | sed 's/^/- /'; } | tee "$report"; exit 2; fi
fi
git read-tree "$tree"; for p in $skip; do git rm -rfq --cached --ignore-unmatch -- "$p"; git ls-tree -r HEAD -- "$p" | git update-index --index-info; done
if [ $code = 1 ]; then while read -r f; do git cat-file -e "HEAD:$f" 2>/dev/null || git rm -fq --cached --ignore-unmatch -- "$f"; done < "$work/files"; fi
git checkout-index -qfa; git diff --cached --name-only --diff-filter=D HEAD | while read -r f; do rm -f -- "$f"; done
printf '%s\t%s\t%s\t%s\n' "$repo" "$new" "$version" "$skip" > "$here/base.tsv"; git add "$here/base.tsv"
echo "$repo: $was to $version, ${ahead#* } commits, merged without conflicts. Build and test before merging." | tee "$report"
