#!/usr/bin/env bash
# Download the APK of the latest release (or a given tag) into ./apk/ and, if a phone is connected over adb,
# install it over the existing app.
#
#   scripts/get-apk.sh            # latest release
#   scripts/get-apk.sh v0.1.4     # a specific release
#   NO_INSTALL=1 scripts/get-apk.sh
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
repo=shubhamcodess/bhakti-status
tag=${1:-$(gh release view --repo "$repo" --json tagName -q .tagName)}

mkdir -p apk
gh release download "$tag" --repo "$repo" --pattern '*.apk' --dir apk --clobber
file=$(ls -t apk/*.apk | head -1)
echo "Downloaded $file ($(du -h "$file" | cut -f1))"

if [[ -z "${NO_INSTALL:-}" ]] && command -v adb >/dev/null && adb get-state >/dev/null 2>&1; then
  echo "Installing on $(adb shell getprop ro.product.model | tr -d '\r')..."
  adb install -r "$file"
else
  echo "No phone over adb: copy $file to the phone and open it, or let the app's Update button do it."
fi
