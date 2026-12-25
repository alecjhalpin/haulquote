// Captures the raw screens used in the App Store pictures from a demo web build.
// Usage: node store/art/capture.cjs <web build dir> <output dir>
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const serve = require('../../tests/screens/serve.cjs');
const [dir, out] = [path.resolve(process.argv[2]), path.resolve(process.argv[3])];
fs.mkdirSync(out, { recursive: true });
const TOP = 62; // room for the iPhone status bar, drawn in frame.cjs

(async () => {
  const srv = await serve(dir);
  const b = await chromium.launch();
  for (const [size, w, h] of [['max', 440, 956], ['pro', 402, 874]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h - TOP }, deviceScaleFactor: 3, hasTouch: true });
    const p = await ctx.newPage();
    const go = async (u) => { await p.goto(srv.url + u); await p.waitForLoadState('networkidle'); await p.waitForTimeout(300); };
    const shot = async (n) => { await p.waitForTimeout(350); await p.screenshot({ path: path.join(out, `${size}-${n}.png`) }); };
    const fill = async (share) => { const r = await p.getByTestId('truck-bed').boundingBox(); await p.mouse.click(r.x + r.width / 3, r.y + r.height * (1 - share)); };
    const tap = (name) => p.getByRole('button', { name, exact: typeof name === 'string' }).locator('visible=true').last().click();
    await go('/');
    await fill(0.4);
    await tap(/Add a couch/);
    for (const i of ['Add Sofa', 'Add Mattress', 'Add Refrigerator']) await tap(i);
    await tap(/^Done/);
    await shot('quote');
    await tap(/^Price \$/);
    await p.getByLabel('Type a price').fill('150');
    await p.keyboard.press('Enter');
    await shot('loss');
    await tap('Clear');
    await tap('Concrete');
    await fill(0.5);
    await p.getByRole('button', { name: 'Household', exact: true }).scrollIntoViewIfNeeded();
    await tap('Concrete');
    await shot('heavy');
    await go('/money');
    await shot('money');
    await go('/job/sign?id=demo17');
    const s = await p.getByTestId('signature').boundingBox();
    const at = (x, y) => [s.x + (x / 300) * s.width, s.y + (y / 120) * s.height];
    const strokes = [
      [[40, 28], [38, 60], [36, 92], [37, 70], [40, 34], [58, 30], [76, 46], [74, 74], [52, 92], [34, 92]],
      [[104, 70], [92, 66], [84, 80], [92, 91], [106, 78], [107, 68], [107, 88], [114, 90], [122, 70], [122, 90], [130, 70], [139, 72], [138, 89], [146, 89]],
      [[168, 70], [156, 66], [149, 80], [157, 91], [170, 78], [171, 68], [171, 88], [182, 88], [204, 74], [226, 82], [252, 62]],
    ];
    for (const line of strokes) {
      await p.mouse.move(...at(...line[0]));
      await p.mouse.down();
      for (let i = 1; i < line.length; i++) await p.mouse.move(...at(...line[i]), { steps: 5 });
      await p.mouse.up();
    }
    await shot('sign');
    await go('/job/demo17');
    await shot('job');
    await go('/paywall');
    await shot('paywall');
    await ctx.close();
  }
  await b.close();
  srv.close();
})();
