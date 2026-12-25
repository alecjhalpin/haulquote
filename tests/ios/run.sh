#!/bin/bash
# Installs the simulator build on two iPhone sizes and runs flow.yaml on each.
# Usage: tests/ios/run.sh <Haulworth.app> <results dir>
set -euo pipefail
app="$1"; out="$(mkdir -p "$2" && cd "$2" && pwd)"; here="$(cd "$(dirname "$0")" && pwd)"
id=com.alecjhalpin.haulworth
command -v maestro >/dev/null || { curl -Ls https://get.maestro.mobile.dev | bash; export PATH="$PATH:$HOME/.maestro/bin"; }
export MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_DRIVER_STARTUP_TIMEOUT=240000
status=0
for device in "iPhone 17 Pro Max" "iPhone 17 Pro"; do
  short="$(echo "$device" | tr -d ' ')"
  udid="$(xcrun simctl list devices available -j | python3 -c "
import json,sys
want=sys.argv[1]
found=[d['udid'] for r,ds in sorted(json.load(sys.stdin)['devices'].items()) if 'iOS' in r for d in ds if d['name']==want]
print(found[-1])" "$device")"
  xcrun simctl boot "$udid" || true
  xcrun simctl bootstatus "$udid" -b >/dev/null
  xcrun simctl status_bar "$udid" override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3
  xcrun simctl ui "$udid" appearance light
  xcrun simctl install "$udid" "$app"
  mkdir -p "$out/$short"
  (cd "$out/$short" && maestro --device "$udid" test "$here/flow.yaml" --format junit --output report.xml --debug-output debug --flatten-debug-output) || status=1
  xcrun simctl io "$udid" screenshot "$out/$short/last.png" || true
  data="$(xcrun simctl get_app_container "$udid" $id data)" && cp "$data/Documents/sample-quote.pdf" "$out/$short/" || { echo "No sample PDF was made"; status=1; }
  xcrun simctl shutdown "$udid" || true
done
exit $status
