#!/usr/bin/env bash
# Puts a release ZIP on the packages branch, where the owner's Zip Puller finds the newest one.
# The branch is a single commit holding the newest three ZIPs. A version already there is never replaced.
# Only the Check workflow on main runs this. Usage: bash tools/publish-package.sh <zip> [remote]
set -euo pipefail
zip=$(realpath "$1")
remote=${2:-origin}
name=$(basename "$zip")
[[ $name =~ ^PiRaiders_v2_package_[0-9]+\.[0-9]+\.[0-9]+\.zip$ ]] || { echo "Not a release ZIP: $name" >&2; exit 2; }
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
export GIT_INDEX_FILE="$work/index"
old=$(git ls-remote "$remote" refs/heads/packages | cut -f1)
if [ -n "$old" ]; then
  git fetch -q --depth=1 "$remote" refs/heads/packages
  git read-tree "$old"
  if [ -n "$(git ls-files "packages/$name")" ]; then echo "$name is already published"; exit 0; fi
fi
git update-index --add --cacheinfo "100644,$(git hash-object -w "$zip"),packages/$name"
git ls-files packages/ | sort -V | head -n -3 | while read -r file; do git update-index --force-remove "$file"; done
if [ -z "$(git ls-files "packages/$name")" ]; then echo "Three newer versions are already published"; exit 0; fi
export GIT_AUTHOR_NAME='PiRaiders packages' GIT_AUTHOR_EMAIL='packages@users.noreply.github.com'
export GIT_COMMITTER_NAME=$GIT_AUTHOR_NAME GIT_COMMITTER_EMAIL=$GIT_AUTHOR_EMAIL
commit=$(git commit-tree "$(git write-tree)" -m "Release ${name//[^0-9.]/}")
# The lease refuses the push if another run published since the read above.
git push -q --force-with-lease="refs/heads/packages:$old" "$remote" "$commit:refs/heads/packages"
echo "Published $name"
