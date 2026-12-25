#!/bin/bash
# Installs the simulator build on an iPhone simulator and runs flow.yaml.
# Usage: tests/ios/run.sh <Haulworth.app> <results dir> <device name>
set -euo pipefail
app="$1"; out="$(mkdir -p "$2" && cd "$2" && pwd)"; device="$3"; here="$(cd "$(dirname "$0")" && pwd)"
id=com.alecjhalpin.haulworth
export MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_DRIVER_STARTUP_TIMEOUT=240000 PATH="$PATH:$HOME/.maestro/bin"
command -v maestro >/dev/null || curl -Ls https://get.maestro.mobile.dev | bash >/dev/null
udid="$(xcrun simctl list devices available -j | python3 -c "
import json,sys
found=[d['udid'] for r,ds in sorted(json.load(sys.stdin)['devices'].items()) if 'iOS' in r for d in ds if d['name']==sys.argv[1]]
print(found[-1])" "$device")"
xcrun simctl boot "$udid" || true
xcrun simctl bootstatus "$udid" -b >/dev/null
xcrun simctl status_bar "$udid" override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3
xcrun simctl ui "$udid" appearance light
xcrun simctl install "$udid" "$app"
status=0
(cd "$out" && maestro --device "$udid" test "$here/flow.yaml" --format junit --output report.xml --debug-output debug --flatten-debug-output) || status=1
xcrun simctl io "$udid" screenshot "$out/last.png" || true
if [ $status -ne 0 ]; then
  echo "What was on screen when it stopped:"
  maestro --device "$udid" hierarchy 2>/dev/null | sed -n '/^{/,$p' | python3 -c "
import json,sys
def walk(n):
    a=n.get('attributes',{}); said=a.get('accessibilityText') or a.get('text') or a.get('title') or a.get('value')
    if said: print('  ', a.get('bounds'), repr(said))
    for c in n.get('children',[]): walk(c)
walk(json.load(sys.stdin))" || true
fi
data="$(xcrun simctl get_app_container "$udid" $id data)"
cp "$data/Documents/sample-quote.pdf" "$out/" || { echo "No sample PDF was made"; status=1; }
exit $status
