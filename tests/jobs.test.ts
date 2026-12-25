import { describe, expect, it } from 'vitest';
import { formatPhone, money, truckShare } from '../src/core/format';
import { jobEstimate, jobResult, jobTotals, jobsCsv, monthlyProfit, periodRange, report } from '../src/core/jobs';
import { quoteHtml, quoteText } from '../src/core/quote';
import { biz, job, load, rates } from './helpers';

const at = (m: number, d: number) => new Date(2026, m, d).getTime();
const closed = (over = {}) =>
  job({ status: 'paid', closedAt: at(5, 12), actuals: { disposal: 100, hours: 2, collected: 400 }, ...over });

describe('results', () => {
  it('uses the estimate, then real numbers once closed', () => {
    expect(jobResult(job()).actual).toBe(false);
    const r = jobResult(closed());
    expect(r.revenue).toBe(400);
    expect(r.cost).toBeCloseTo(2 * 2 * rates.wage + 100 + jobEstimate(job()).cost.truck);
  });
  it('does not count sales tax as income', () => {
    const j = closed({ rates: { ...rates, taxPct: 10 }, actuals: { disposal: 0, hours: 0, collected: 440 } });
    expect(jobResult(j).revenue).toBeCloseTo(400);
  });
  it('rounds tax to cents', () => {
    const t = jobTotals(job({ rates: { ...rates, taxPct: 7.25 }, load: load({ piles: [{ material: 'household', yards: 7 }], price: 333 }) }));
    expect(t.tax).toBe(24.14);
    expect(t.total).toBe(357.14);
  });
});

describe('report', () => {
  it('counts money when the job closed, and wins when it was quoted', () => {
    const jobs = [closed(), job({ id: 'b', status: 'lost' }), job({ id: 'c', status: 'quoted' })];
    const june = report(jobs, at(5, 1), at(6, 1));
    expect(june.jobs).toBe(1);
    expect(june.winRate).toBe(0.5);
    expect(report(jobs, at(6, 1), at(7, 1)).jobs).toBe(0);
    expect(report([], 0, 1).winRate).toBeNull();
  });
  it('learns dump drift only after three real tickets', () => {
    const guess = jobEstimate(job()).cost.disposal;
    const j = (id: string) => closed({ id, actuals: { disposal: guess * 1.2, hours: 2, collected: 400 } });
    expect(report([j('a'), j('b')], 0, Infinity).dumpDrift).toBeNull();
    expect(report([j('a'), j('b'), j('c')], 0, Infinity).dumpDrift).toBeCloseTo(1.2);
  });
  it('tracks what is still owed', () => {
    expect(report([closed({ status: 'done' })], 0, 1).owed).toBe(400);
  });
  it('splits months without gaps or overlap', () => {
    const now = at(0, 15);
    expect(periodRange('last', now)).toEqual([new Date(2025, 11, 1).getTime(), at(0, 1)]);
    const m = monthlyProfit([closed()], at(7, 3));
    expect(m).toHaveLength(6);
    expect(m.filter((x) => x.profit !== 0)).toHaveLength(1);
  });
});

describe('exports', () => {
  it('escapes CSV and blocks spreadsheet formulas', () => {
    const csv = jobsCsv([job({ customer: { name: '=HYPERLINK("x")', phone: '', email: '', address: '1 Main, Apt "2"' } })]);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain('"1 Main, Apt ""2"""');
    expect(csv.split('\r\n')).toHaveLength(2);
  });
  it('escapes customer text in the quote and never leaks costs', () => {
    const html = quoteHtml(job({ customer: { name: '<script>x</script>', phone: '', email: '', address: '' } }), biz, { branded: true });
    expect(html).not.toContain('<script>');
    expect(html.toLowerCase()).not.toMatch(/margin:? \d+%|profit/);
    expect(html).toContain('Quoted with Haulworth');
    expect(quoteHtml(job(), biz, { branded: false })).not.toContain('Haulworth');
  });
  it('turns into an invoice, then a receipt', () => {
    expect(quoteHtml(closed({ status: 'done' }), biz, { branded: false })).toContain('Amount due');
    expect(quoteHtml(closed(), biz, { branded: false })).toContain('Receipt');
  });
  it('writes a text message that works without a name or business', () => {
    expect(quoteText(job(), biz)).toMatch(/^Hi Dana, it's Ace Hauling\. Your price is \$/);
    const bare = quoteText(job({ customer: { name: '', phone: '', email: '', address: '' } }), { ...biz, name: '' });
    expect(bare.startsWith('Hi, your price is $')).toBe(true);
  });
});

describe('format', () => {
  it('reads like a hauler talks', () => {
    expect([0, 0.02, 0.25, 0.5, 0.98, 1.24, 2].map(truckShare)).toEqual([
      'Empty truck', '⅛ truck', '¼ truck', '½ truck', 'Full truck', '1¼ trucks', '2 trucks',
    ]);
  });
  it('formats money and phones', () => {
    expect([money(1234567), money(-40), money(-0.2), money(12.5, true)]).toEqual(['$1,234,567', '−$40', '$0', '$12.50']);
    expect(formatPhone('1 555 010 0199')).toBe('(555) 010-0199');
    expect(formatPhone('ext 12')).toBe('ext 12');
  });
});
