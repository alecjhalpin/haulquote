// Renders the icon set from icon.svg. Usage: node store/art/render.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '../..');
const svg = fs.readFileSync(path.join(__dirname, 'icon.svg'), 'utf8');
const bare = svg.replace(/<rect width="1024" height="1024" fill="#006747"\/>/, '');
(async () => {
  const b = await chromium.launch();
  const shot = async (html, size, file, transparent) => {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<style>*{margin:0}svg{display:block;width:100%;height:100%}</style>${html}`);
    await p.screenshot({ path: path.join(root, 'assets', file), omitBackground: transparent });
    await p.close();
  };
  await shot(svg, 1024, 'icon.png', false);
  await shot(`<div style="width:512px;height:512px;border-radius:112px;overflow:hidden">${svg}</div>`, 512, 'splash.png', true);
  await shot(`<div style="width:1024px;height:1024px;padding:190px;box-sizing:border-box">${bare}</div>`, 1024, 'android-icon-foreground.png', true);
  await shot(svg, 96, 'favicon.png', false);
  await b.close();
})();
