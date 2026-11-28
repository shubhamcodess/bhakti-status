#!/usr/bin/env bash
# Cut a release: tag main as vX.Y.Z and push the tag. CI builds the signed APK, sets the app version from the tag
# and attaches the APK to a GitHub release; installed apps then offer "Update now" on the home screen.
#
#   scripts/release.sh            # next patch version (v0.1.3 -> v0.1.4)
#   scripts/release.sh minor      # v0.1.3 -> v0.2.0
#   scripts/release.sh 1.0.0      # exact version
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

git fetch -q origin main --tags
last=$(git tag -l 'v[0-9]*.[0-9]*.[0-9]*' --sort=-v:refname | head -1)
last=${last:-v$(node -p "require('./src-tauri/tauri.conf.json').version")}
IFS=. read -r MA MI PA <<<"${last#v}"

case "${1:-patch}" in
  patch) next="$MA.$MI.$((PA + 1))" ;;
  minor) next="$MA.$((MI + 1)).0" ;;
  major) next="$((MA + 1)).0.0" ;;
  [0-9]*.[0-9]*.[0-9]*) next="$1" ;;
  *) echo "usage: $0 [patch|minor|major|X.Y.Z]" >&2; exit 1 ;;
esac

if git rev-parse -q --verify "refs/tags/v$next" >/dev/null; then echo "v$next already exists" >&2; exit 1; fi
if ! gh secret list 2>/dev/null | grep -q ANDROID_KEYSTORE_BASE64; then
  echo "Warning: ANDROID_KEYSTORE_* secrets are not set. CI will sign with a throw-away debug key and" >&2
  echo "phones cannot update to this APK in place. See README > Signing." >&2
  read -r -p "Release anyway? [y/N] " ok; [[ "$ok" == [yY] ]] || exit 1
fi

echo "Releasing v$next from origin/main ($(git rev-parse --short origin/main)), previous: $last"
git tag -a "v$next" -m "Bhakti Status v$next" origin/main
git push -q origin "v$next"
echo "Pushed v$next. Build: https://github.com/shubhamcodess/bhakti-status/actions/workflows/android.yml"
echo "When it finishes: scripts/get-apk.sh v$next"
