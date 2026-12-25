#!/bin/bash
# Swaps the current JavaScript into an app that's already compiled.
# Usage: tests/ios/bundle.sh <Haulworth.app>
set -euo pipefail
app="$1"
test -f "$app/main.jsbundle"
rm -rf "$app/main.jsbundle" "$app/assets"
npx expo export:embed --platform ios --dev false --minify false --bytecode true --reset-cache \
  --entry-file node_modules/expo-router/entry.js --bundle-output "$app/main.jsbundle" --assets-dest "$app"
test -s "$app/main.jsbundle"
