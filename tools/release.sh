#!/usr/bin/env bash
# Saves the version the release job just made on main, then puts its ZIP on the packages branch. Only the Check workflow on main runs this.
# Usage: bash tools/release.sh <version, or empty when no notes were waiting> <zip> [remote]
set -euo pipefail
version=$1 zip=$2 remote=${3:-origin}
if [ -n "$version" ]; then
  git add -A gas/Code.gs src/core/00-base.js docs/CHANGELOG.md docs/changes
  git -c user.name='PiRaiders packages' -c user.email='packages@users.noreply.github.com' commit -q -m "Release $version"
  # Refused when another merge landed meanwhile. That merge's own run then releases these notes too.
  if ! git push -q "$remote" HEAD:refs/heads/main; then
    git fetch -q "$remote" refs/heads/main
    if git merge-base --is-ancestor FETCH_HEAD HEAD; then echo "Could not save version $version on main" >&2; exit 1; fi
    echo "main moved on. Its newer run releases these notes."
    exit 0
  fi
fi
bash "$(dirname "$0")/publish-package.sh" "$zip" "$remote"
