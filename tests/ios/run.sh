#!/bin/bash
# Runs store.yaml (App Store pictures) and job.yaml (a whole job) on iPhone simulators.
# Usage: tests/ios/run.sh <Haulworth.app> <results dir> <device name>...
set -euo pipefail
app="$1"; out="$(mkdir -p "$2" && cd "$2" && pwd)"; here="$(cd "$(dirname "$0")" && pwd)"; shift 2
id=com.alecjhalpin.haulworth
export MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_DRIVER_STARTUP_TIMEOUT=240000 PATH="$PATH:$HOME/.maestro/bin"
command -v maestro >/dev/null || curl -Ls https://get.maestro.mobile.dev | bash >/dev/null
status=0
for device in "$@"; do
  dir="$out/${device// /}"; mkdir -p "$dir"
  udid="$(xcrun simctl list devices available -j | python3 -c "
import json,sys
found=[d['udid'] for r,ds in sorted(json.load(sys.stdin)['devices'].items()) if 'iOS' in r for d in ds if d['name']==sys.argv[1]]
print(found[-1])" "$device")"
  xcrun simctl boot "$udid" || true
  xcrun simctl bootstatus "$udid" -b >/dev/null
  xcrun simctl status_bar "$udid" override --time 9:41 --batteryState discharging --batteryLevel 100 --cellularBars 4 --wifiBars 3
  xcrun simctl ui "$udid" appearance light
  xcrun simctl install "$udid" "$app"
  (cd "$dir" && maestro --device "$udid" test "$here/store.yaml" "$here/job.yaml" --format junit --output report.xml --debug-output debug --flatten-debug-output) || { status=1; python3 "$here/why.py" "$dir/debug" || true; }
  data="$(xcrun simctl get_app_container "$udid" $id data)"
  cp "$data/Documents/sample-quote.pdf" "$dir/" || { echo "No sample PDF was made"; status=1; }
  xcrun simctl shutdown "$udid" || true
done
exit $status
