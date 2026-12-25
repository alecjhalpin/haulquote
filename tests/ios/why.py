"""Prints why a flow failed, so the job log is enough: the failed step, the words on screen, and iOS's own keyboard trouble.
Usage: why.py <maestro debug folder>"""
import glob, json, os, re, sys

def words(node, seen):
    a = node.get('attributes', {})
    text = ' = '.join(a[k] for k in ('accessibilityText', 'hintText', 'text') if a.get(k))
    if text and text not in seen:
        seen.append(text)
    for child in node.get('children', []):
        words(child, seen)
    return seen

for flow in sorted(glob.glob(os.path.join(sys.argv[1], '*', ''))):
    screens = sorted(glob.glob(flow + 'screen-hierarchy/*.json'))
    if not screens:
        continue
    print(f'--- {os.path.basename(flow[:-1])} failed at {os.path.basename(screens[-1])}')
    for text in words(json.load(open(screens[-1])), []):
        print('   ', text.replace('\n', ' / '))
    keyboard, app = None, re.compile(r'^\S+ (\S+).*Haulworth\[')
    for line in open(flow + 'logs/device-simulator.log', errors='replace'):
        at = app.match(line)
        if not at:
            continue
        link = re.search(r'\[(0x\w+)\]', line)
        if link and 'activating' in line and 'KeyboardManagement' in line:
            keyboard = link[1]
        elif link and link[1] == keyboard and 'CONNECTION_INTERRUPTED' in line:
            print('   ', at[1], "iOS's keyboard restarted")
        elif 'forSetDelegate:(nil)' in line:
            print('   ', at[1], 'a text box lost focus')
        elif 'forSetDelegate:<' in line:
            print('   ', at[1], 'a text box got focus')
        elif 'Keyboard adds a string' in line:
            print('   ', at[1], 'key')
