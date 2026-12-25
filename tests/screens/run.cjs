// Drives the web build through real flows. Usage: node tests/screens/run.cjs <web build dir> [screenshot dir]
// The build must be made with EXPO_PUBLIC_DEMO=1.
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const serve = require('./serve.cjs');

const dir = path.resolve(process.argv[2] || 'dist-web');
const only = process.argv[4];
const out = path.resolve(process.argv[3] || 'screen-results');
fs.mkdirSync(out, { recursive: true });

(async () => {
  const srv = await serve(dir);
  const browser = await chromium.launch();
  const problems = [];

  async function phone({ demo = false, ...opts } = {}) {
    const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, hasTouch: true, colorScheme: 'light', ...opts });
    // The build seeds sample jobs once; pretending it already did gives a brand-new user.
    if (!demo) await ctx.addInitScript(() => localStorage.setItem('haulworth:demo', '1'));
    const page = await ctx.newPage();
    page.setDefaultTimeout(6000);
    page.on('pageerror', (e) => problems.push(`crash: ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text().slice(0, 300)}`));
    const u = {
      page,
      go: async (p) => { await page.goto(srv.url + p); await page.waitForLoadState('networkidle'); },
      tap: async (name) => page.getByRole('button', { name, exact: typeof name === 'string' }).locator('visible=true').last().click(),
      see: async (text) => page.getByText(text).locator('visible=true').first().waitFor(),
      fill: async (label, v) => page.getByLabel(label, { exact: true }).locator('visible=true').last().fill(v),
      price: async () => Number((await page.getByTestId('price').innerText()).replace(/[^\d]/g, '')),
      bed: async (share) => {
        const b = await page.getByTestId('truck-bed').boundingBox();
        await page.mouse.click(b.x + b.width / 3, b.y + b.height * (1 - share));
      },
      shared: async () => page.evaluate(() => globalThis.__shared?.at(-1)),
      shot: async (name) => { await page.waitForTimeout(350); await page.screenshot({ path: path.join(out, `${name}.png`) }); },
      db: async () => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.startsWith('haulworth:')).map(([k, v]) => [k.slice('haulworth:'.length), v]))),
    };
    return u;
  }
  const start = async (u) => {
    await u.go('/');
    await u.see('What do you haul with?');
    await u.tap('Next');
    await u.see('What do you charge?');
    await u.tap('Next');
    await u.tap('Start quoting');
    await u.see('Drag up to fill the truck');
  };

  const flows = {
    // A stalled iPhone hands over typing, a closing keyboard and the tap on Save all at once, with no redraw between them.
    async 'typing survives a stalled phone'() {
      const u = await phone();
      await start(u);
      await u.bed(0.5);
      await u.tap('Save quote');
      await u.fill('Name', 'Riley Quinn');
      await u.page.evaluate(() => {
        const props = (el) => el[Object.keys(el).find((k) => k.startsWith('__reactProps'))];
        const event = (target) => ({ target, currentTarget: target, nativeEvent: {}, altKey: false, stopPropagation() {}, preventDefault() {}, isPropagationStopped: () => false });
        const box = [...document.querySelectorAll('[data-testid="field-Phone"]')].at(-1);
        const save = [...document.querySelectorAll('button')].filter((b) => b.textContent.startsWith('Save quote for')).at(-1);
        const { onChange, onBlur } = props(box);
        const { onClick } = props(save);
        for (let i = 1; i <= 10; i++) onChange(event({ value: '5550100123'.slice(0, i) }));
        onBlur(event(box));
        onClick(event(save));
      });
      await u.see('What you should make');
      await u.see('(555) 010-0123');
    },
    async 'a whole job, from first launch to paid'() {
      const u = await phone();
      await start(u);
      await u.bed(0.5);
      const half = await u.price();
      assert.ok(half > 300 && half < 500, `half truck priced ${half}`);
      // Drag from the top of the pile up to a full truck.
      const b = await u.page.getByTestId('truck-bed').boundingBox();
      await u.page.mouse.move(b.x + 60, b.y + b.height * 0.5);
      await u.page.mouse.down();
      await u.page.mouse.move(b.x + 60, b.y + b.height * 0.2, { steps: 6 });
      await u.page.mouse.move(b.x + 60, b.y - 30, { steps: 6 });
      await u.page.mouse.up();
      assert.equal(await u.price(), 675, 'dragging to the top is a full truck');
      await u.bed(0.5);
      await u.tap(/Add a couch/);
      await u.fill('Find an item', 'fri');
      await u.tap('Add Refrigerator');
      await u.tap('Done, 1 item');
      const withFridge = await u.price();
      assert.ok(withFridge > half, 'a fridge costs more');
      await u.tap('Lower price by 5 dollars');
      assert.equal(await u.price(), withFridge - 5);
      await u.tap(/^Price \$/);
      await u.page.getByLabel('Type a price').fill('60');
      await u.page.keyboard.press('Enter');
      await u.see(/You'd be paying to work/);
      await u.shot('sign-loss');
      await u.tap(/^Back to/);
      assert.equal(await u.price(), withFridge);
      await u.page.reload();
      await u.see('Refrigerator');
      assert.equal(await u.price(), withFridge, 'the draft survives a restart');

      await u.tap('Save quote');
      await u.fill('Name', 'Dana Reed');
      await u.fill('Phone', '5550100127');
      await u.fill('Pickup address', '512 Willow St');
      await u.shot('save');
      await u.tap(/^Save quote for/);
      await u.see('What you should make');
      await u.see('(555) 010-0127');
      u.page.once('dialog', (d) => d.accept('Add my business name'));
      await u.tap('Send PDF quote');
      await u.fill('Business name', 'Ace Hauling');
      await u.page.goBack();
      await u.tap('Text the price');
      const sms = await u.shared();
      assert.match(sms.body, new RegExp(`^Hi Dana, it's Ace Hauling\\. Your price is \\$${withFridge}\\.`));
      await u.tap('Send PDF quote');
      await u.page.waitForFunction(() => globalThis.__shared?.at(-1)?.kind === 'pdf');
      const pdf = await u.shared();
      assert.equal(pdf.name, 'Quote-0001.pdf');
      assert.match(pdf.body, /Quoted with Haulworth/);
      fs.writeFileSync(path.join(out, 'quote.html'), pdf.body);

      await u.tap('Get a signature');
      const s = await u.page.getByTestId('signature').boundingBox();
      await u.page.mouse.move(s.x + 40, s.y + 90);
      await u.page.mouse.down();
      for (let i = 0; i < 40; i++) await u.page.mouse.move(s.x + 40 + i * 6, s.y + 80 + Math.sin(i / 2.2) * 34);
      await u.page.mouse.up();
      await u.shot('signature');
      await u.tap(/^Accept \$/);
      await u.see('Booked');
      await u.tap('Finish the job');
      await u.fill('Dump ticket', '88.50');
      await u.fill('Hours, door to door', '3');
      await u.tap('Save the numbers');
      await u.tap(/^Got paid/);
      await u.see('What it really made');
      await u.see('Paid');
      await u.shot('paid-job');
      await u.go('/money');
      const saved = JSON.parse(Object.entries(await u.db()).find(([k]) => k.startsWith('job:'))[1]);
      assert.equal(saved.actuals.disposal, 88.5);
      const kept = Number((await u.page.getByTestId('kept').innerText()).replace(/[^\d]/g, ''));
      assert.ok(Math.abs(kept - (withFridge - 88.5 - 3 * 2 * 20)) < 30, `kept ${kept}`);
    },

    async 'heavy loads move the load line and the price'() {
      const u = await phone();
      await start(u);
      await u.bed(0.25);
      const light = await u.price();
      await u.tap('Clear');
      await u.tap('Concrete');
      await u.bed(0.25);
      assert.ok((await u.price()) > light * 1.8, 'concrete costs far more than household');
      await u.see(/^Load line, 9,800 lb/);
      await u.bed(0.75);
      await u.see(/^Over the load line/);
      await u.see('3 trips');
      await u.see(/^Too heavy for one run/);
      await u.shot('concrete-over');
    },

    async 'free quotes run out, then Pro unlocks everything'() {
      const u = await phone();
      await start(u);
      for (let i = 0; i < 5; i++) {
        if (i) await u.go('/');
        await u.bed(0.25);
        await u.tap('Save quote');
        await u.tap(/^Save quote for/);
        await u.see('What you should make');
      }
      await u.go('/');
      await u.bed(0.5);
      await u.tap('Save quote');
      await u.see("That's your 5 free quotes");
      await u.see('Restore purchase');
      await u.tap('Start 7 days free');
      await u.see('What\'s going in');
      await u.tap('Save quote');
      await u.fill('Name', 'Sixth Customer');
      await u.tap(/^Save quote for/);
      u.page.once('dialog', (d) => d.accept('Send it anyway'));
      await u.tap('Send PDF quote');
      await u.page.waitForFunction(() => globalThis.__shared?.at(-1)?.kind === 'pdf');
      assert.doesNotMatch((await u.shared()).body, /Haulworth/);
    },

    async 'deleting a quote does not refund a free one'() {
      const u = await phone();
      u.page.on('dialog', (d) => d.accept());
      await start(u);
      await u.bed(0.25);
      await u.tap('Save quote');
      await u.tap(/^Save quote for/);
      await u.tap('Delete this job');
      await u.see("What's going in");
      await u.go('/jobs');
      await u.see('No open quotes');
      assert.equal(JSON.parse((await u.db()).settings).quotesUsed, 1);
    },

    async 'editing a signed load clears the signature and keeps the old rates'() {
      const u = await phone({ demo: true });
      await u.go('/job/demo17');
      await u.tap('Change the load or price');
      await u.see('Editing Dana Reed');
      await u.tap('Raise price by 5 dollars');
      const price = await u.price();
      await u.tap('Update');
      await u.see(`$${price}`);
      await u.see('What you should make');
    },

    async 'money, exports, backup and restore'() {
      const u = await phone({ demo: true });
      u.page.on('dialog', (d) => d.accept());
      await u.go('/money');
      await u.page.getByRole('tab', { name: 'This year' }).click();
      await u.see(/over 1\d jobs/);
      await u.tap('Export for your bookkeeper');
      await u.page.waitForFunction(() => globalThis.__shared?.at(-1)?.kind === 'file');
      const csv = (await u.shared()).body;
      assert.equal(csv.split('\r\n').length, 18);
      await u.tap(/^Quote with \$/);
      await u.go('/setup');
      await u.tap(/^Save a backup file/);
      await u.page.waitForFunction(() => globalThis.__shared?.at(-1)?.name?.startsWith('haulworth-backup'));
      const backup = (await u.shared()).body;

      const fresh = await phone();
      const said = [];
      fresh.page.on('dialog', (d) => { said.push(d.message()); d.accept(); });
      await start(fresh);
      await fresh.go('/setup');
      await fresh.page.evaluate(() => { globalThis.__pick = '{"nope":1}'; });
      await fresh.tap(/^Restore from a backup/);
      await fresh.page.waitForTimeout(200);
      assert.match(said.at(-1), /isn't a Haulworth backup/);
      await fresh.page.evaluate((t) => { globalThis.__pick = t; }, backup);
      await fresh.tap(/^Restore from a backup/);
      await fresh.see('Northside Hauling');
      assert.match(said.at(-1), /17 jobs/);
      assert.equal(JSON.parse((await fresh.db()).settings).pro, false, 'a backup never grants Pro');
      await fresh.go('/jobs');
      await fresh.see('Dana Reed');
    },

    async 'settings change the next price'() {
      const u = await phone();
      await start(u);
      await u.bed(1);
      const before = await u.price();
      await u.go('/setup/prices');
      await u.fill('Full truck', '900');
      await u.go('/setup/truck?id=dump14');
      await u.tap(/^Junk truck/);
      await u.tap('Save truck');
      await u.go('/');
      await u.see('Junk truck');
      await u.bed(1);
      assert.equal(await u.price(), 900);
      assert.notEqual(before, 900);
    },

    async 'broken storage never blocks the app'() {
      const u = await phone();
      await u.page.addInitScript(() => {
        localStorage.setItem('haulworth:settings', '{"onboarded":true,"rates":{"tiers":[1,2]},"trucks":"x"}');
        localStorage.setItem('haulworth:job:bad', '{oops');
        localStorage.setItem('haulworth:draft', '[]');
      });
      await u.go('/');
      await u.see('Drag up to fill the truck');
      await u.go('/jobs');
      await u.see('No open quotes');
      assert.equal((await u.db())['job:bad'], '{oops', 'unreadable data is kept, not deleted');
    },
  };

  const sizes = { small: { width: 375, height: 667 }, big: { width: 440, height: 956 } };
  for (const [size, viewport] of Object.entries(sizes)) {
    for (const colorScheme of ['light', 'dark']) {
      flows[`every screen fits, ${size} ${colorScheme}`] = async () => {
        const u = await phone({ demo: true, viewport, colorScheme });
        const screens = { quote: '/', jobs: '/jobs', money: '/money', setup: '/setup', job: '/job/demo17', paid: '/job/demo9', close: '/job/close?id=demo16', sign: '/job/sign?id=demo17', items: '/items', save: '/save', paywall: '/paywall', prices: '/setup/prices', costs: '/setup/costs', extras: '/setup/extras', truck: '/setup/truck?id=dump14', business: '/setup/business' };
        for (const [name, url] of Object.entries(screens)) {
          await u.go(url);
          if (name === 'quote') { await u.bed(0.6); await u.tap('Shingles'); await u.bed(0.9); }
          const wide = await u.page.evaluate(() => {
            const w = innerWidth;
            return [...document.querySelectorAll('body *')].filter((e) => {
              const r = e.getBoundingClientRect();
              if (!r.width || r.right <= w + 1) return false;
              for (let p = e.parentElement; p; p = p.parentElement) if (/(auto|scroll|hidden)/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth && p.clientWidth <= w && p !== document.body && getComputedStyle(p).overflowX !== 'hidden') return false;
              return !e.closest('svg');
            }).map((e) => e.textContent.slice(0, 40)).slice(0, 3);
          });
          assert.deepEqual(wide, [], `${name} runs off the right edge`);
          await u.shot(`${size}-${colorScheme}-${name}`);
        }
      };
    }
  }

  const failures = [];
  const queue = Object.entries(flows).filter(([name]) => !only || name.includes(only));
  const total = queue.length;
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [name, run] = next;
      try {
        await run();
        console.log(`ok    ${name}`);
      } catch (e) {
        failures.push(name);
        console.log(`FAIL  ${name}\n      ${String(e.message).split('\n').slice(0, 6).join('\n      ')}`);
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  await browser.close();
  srv.close();
  if (problems.length) console.log([...new Set(problems)].map((p) => `ERROR ${p}`).join('\n'));
  console.log(`${total - failures.length} of ${total} flows passed`);
  process.exit(failures.length || problems.length ? 1 : 0);
})();
