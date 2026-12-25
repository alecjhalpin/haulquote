// Frames raw screens as App Store pictures.
// Usage: node store/art/frame.cjs <capture.cjs output>
//        node store/art/frame.cjs <iphone-screens from the Check workflow> --native
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '../..');
const raw = path.resolve(process.argv[2]);
const native = process.argv.includes('--native');
const out = path.join(root, 'fastlane/screenshots/en-US');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const GREEN = ['#006747', '#fff'];
const SHOTS = [
  ['quote', "Know what you'll keep before you say the price", GREEN],
  ['heavy', 'Concrete hits the limit at a third full', ['#FFC916', '#14201B']],
  ['loss', 'See which deals would cost you money', ['#B3202C', '#fff']],
  ['sign', 'Get a yes in the driveway', GREEN],
  ['money', 'Find out what every job really made', GREEN],
  ['job', 'Quote, invoice and receipt from one job', GREEN],
];
const SIZES = { max: [440, 956], pro: [402, 874] };
const PHONE = { max: 'iPhone17ProMax', pro: 'iPhone17Pro' };
const shot = (size, name) =>
  fs.readFileSync(path.join(raw, native ? `${PHONE[size]}/debug/store/takeScreenshot/${name}.png` : `${size}-${name}.png`)).toString('base64');
const font = (w) => fs.readFileSync(path.join(root, `docs/fonts/overpass-${w}.ttf`)).toString('base64');
const status = (w) => `<div style="height:62px;display:flex;justify-content:space-between;align-items:center;padding:8px 34px 0 50px;font:600 17px -apple-system,Inter,sans-serif;color:#14201b">
  <span>9:41</span><svg width="76" height="14" viewBox="0 0 76 14" fill="#14201b"><rect x="0" y="8" width="3" height="5" rx="1"/><rect x="5" y="6" width="3" height="7" rx="1"/><rect x="10" y="3" width="3" height="10" rx="1"/><rect x="15" y="0" width="3" height="13" rx="1"/>
  <path d="M33 13l3-3.6a4.6 4.6 0 0 0-6 0zM27.300 6.300a8.700 8.700 0 0 1 11.400 0l1.700-2a11.300 11.300 0 0 0-14.800 0z" /><rect x="47.500" y=".5" width="23" height="12" rx="3.500" fill="none" stroke="#14201b" opacity=".5"/><rect x="49" y="2" width="20" height="9" rx="2"/><rect x="72" y="4.500" width="1.500" height="4" rx=".7" opacity=".5"/></svg></div>`;

(async () => {
  const b = await chromium.launch();
  for (const [size, [w, h]] of Object.entries(SIZES)) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 3 });
    for (const [i, [name, words, [face, ink]]] of SHOTS.entries()) {
      const img = shot(size, name);
      const k = w / 440;
      await p.setContent(`<style>
        @font-face{font-family:O;src:url(data:font/ttf;base64,${font('extrabold')})}
        *{box-sizing:border-box;margin:0} body{width:${w}px;height:${h}px;background:#26322D;overflow:hidden;position:relative;display:flow-root}
        .sign{margin:${26 * k}px ${20 * k}px 0;background:${face};border-radius:22px;padding:6px;height:${166 * k}px}
        .in{border:3.500px solid ${ink};border-radius:17px;height:100%;display:flex;align-items:center;justify-content:center;padding:8px 18px 2px}
        h1{font:400 ${36 * k}px/1.14 O;letter-spacing:-.02em;color:${ink};text-align:center;text-wrap:balance}
        .post{position:absolute;top:${188 * k}px;width:${12 * k}px;height:40px;background:#8B9791}
        .phone{position:absolute;left:${30 * k}px;right:${30 * k}px;top:${218 * k}px;border-radius:${46 * k}px;overflow:hidden;background:#EBEFED;border:${7 * k}px solid #0A0F0D}
        .scale{width:${w}px;transform-origin:0 0;transform:scale(${(w - 74 * k) / w})} img{display:block;width:100%}
      </style><div class="post" style="left:${92 * k}px"></div><div class="post" style="right:${92 * k}px"></div>
      <div class="sign"><div class="in"><h1>${words}</h1></div></div>
      <div class="phone"><div class="scale">${native ? '' : status(w)}<img src="data:image/png;base64,${img}"></div></div>`);
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(80);
      await p.screenshot({ path: path.join(out, `${size}-${i + 1}-${name}.png`), omitBackground: false });
    }
    await p.close();
  }
  // The picture App Review wants with each subscription: the paywall, plain, at full phone size.
  // A simulator can't load prices, so this one always comes from capture.cjs.
  if (!native) {
    const p = await b.newPage({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3 });
    await p.setContent(`<body style="margin:0;background:#EBEFED">${status(402)}<img style="display:block;width:100%" src="data:image/png;base64,${shot('pro', 'paywall')}">`);
    await p.screenshot({ path: path.join(root, 'store/paywall.png') });
  }
  await b.close();
})();
