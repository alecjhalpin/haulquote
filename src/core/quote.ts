import { itemById, materialById } from './catalog';
import { exactMoney, jobNumber, longDate, truckShare } from './format';
import { jobEstimate, jobTotals } from './jobs';
import type { Business, Job } from './types';

export interface QuoteLine {
  label: string;
  detail: string;
}

/** What the customer sees being hauled. Never shows costs, weights or margin. */
export function quoteLines(job: Job): QuoteLine[] {
  const lines: QuoteLine[] = [];
  for (const p of job.load.piles) {
    if (p.yards > 0) {
      const n = Math.round(p.yards * 10) / 10;
      lines.push({
        label: p.material === 'household' ? 'Household junk' : materialById(p.material).name,
        detail: `about ${n} cubic ${n === 1 ? 'yard' : 'yards'}`,
      });
    }
  }
  for (const [id, qty] of Object.entries(job.load.items)) {
    const it = itemById(id);
    if (it && qty > 0) lines.push({ label: it.name, detail: `× ${qty}` });
  }
  for (const a of job.rates.adders) {
    const qty = job.load.adders[a.id] ?? 0;
    if (qty > 0) lines.push({ label: a.name, detail: qty > 1 ? `× ${qty}` : 'included' });
  }
  return lines;
}

export const quoteExpiry = (job: Job, biz: Business): number =>
  job.createdAt + biz.validDays * 86_400_000;

export function quoteText(job: Job, biz: Business): string {
  const { total, tax } = jobTotals(job);
  const first = job.customer.name.trim().split(/\s+/)[0];
  const from = biz.name.trim();
  return [
    `Hi${first ? ` ${first}` : ''}, ${from ? `it's ${from}. Your` : 'your'} price is ${exactMoney(total)}${tax > 0 ? ' including tax' : ''}.`,
    `That covers loading, hauling and disposal (${truckShare(jobEstimate(job).fill).toLowerCase()}).`,
    `Good until ${longDate(quoteExpiry(job, biz))}. Reply YES to book it.`,
  ].join(' ');
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const para = (s: string) => esc(s.trim()).replace(/\n/g, '<br>');

export interface QuoteHtmlOptions {
  /** data: URIs */
  photos?: string[];
  branded: boolean;
}

export function quoteHtml(job: Job, biz: Business, opts: QuoteHtmlOptions): string {
  const { price, tax, total } = jobTotals(job);
  const lines = quoteLines(job);
  const c = job.customer;
  const paid = job.status === 'paid';
  const title = paid ? 'Receipt' : job.status === 'done' ? 'Invoice' : 'Quote';
  const contact = [biz.phone, biz.email, biz.license && `License ${biz.license}`].filter(Boolean) as string[];
  const billed = job.actuals && (job.status === 'done' || paid) ? job.actuals.collected : total;

  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  @page { size: Letter; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; font: 14px/1.5 -apple-system, "Helvetica Neue", Arial, sans-serif; color: #16201c; }
  header { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; padding-bottom: 18px; border-bottom: 3px solid #006747; }
  h1 { font-size: 24px; line-height: 1.2; margin: 0 0 4px; }
  .muted { color: #55625c; }
  .right { text-align: right; }
  .doc { font-size: 18px; font-weight: 700; }
  .cols { display: flex; gap: 32px; margin: 22px 0; }
  .cols > div { flex: 1; }
  h2 { font-size: 13px; margin: 0 0 4px; color: #55625c; font-weight: 600; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 9px 0; border-bottom: 1px solid #d9dedb; vertical-align: top; }
  td:last-child { text-align: right; color: #55625c; white-space: nowrap; }
  .totals td { border: 0; padding: 4px 0; color: #16201c; }
  .grand { margin-top: 14px; background: #006747; color: #fff; border-radius: 10px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: baseline; -webkit-print-color-adjust: exact; }
  .grand b { font-size: 30px; line-height: 1; }
  .photos { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 22px; }
  .photos img { width: 158px; height: 158px; object-fit: cover; border-radius: 8px; }
  .terms { margin-top: 22px; font-size: 12px; }
  .sign { margin-top: 22px; width: 300px; page-break-inside: avoid; }
  .sign svg { display: block; width: 300px; height: 120px; border-bottom: 1px solid #16201c; }
  footer { margin-top: 28px; font-size: 11px; color: #7a8680; }
</style></head><body>
<header>
  <div><h1>${esc(biz.name.trim() || 'Junk removal')}</h1><div class="muted">${contact.map(esc).join('<br>')}</div></div>
  <div class="right"><div class="doc">${title} ${jobNumber(job.number)}</div>
  <div class="muted">${longDate(job.closedAt && title !== 'Quote' ? job.closedAt : job.createdAt)}${title === 'Quote' ? `<br>Good until ${longDate(quoteExpiry(job, biz))}` : ''}</div></div>
</header>
<div class="cols">
  <div><h2>For</h2>${esc(c.name.trim() || 'Customer')}${c.phone ? `<br>${esc(c.phone)}` : ''}${c.email ? `<br>${esc(c.email)}` : ''}</div>
  <div><h2>Pickup address</h2>${c.address.trim() ? para(c.address) : 'To be confirmed'}</div>
</div>
<table>${lines.map((l) => `<tr><td>${esc(l.label)}</td><td>${esc(l.detail)}</td></tr>`).join('')}
<tr><td>Loading, hauling and disposal</td><td>included</td></tr></table>
${tax > 0 ? `<table class="totals" style="margin-top:12px"><tr><td>Subtotal</td><td>${exactMoney(price)}</td></tr><tr><td>Sales tax (${job.rates.taxPct}%)</td><td>${exactMoney(tax)}</td></tr></table>` : ''}
<div class="grand"><span>${paid ? 'Paid' : title === 'Invoice' ? 'Amount due' : 'Your price'}</span><b>${exactMoney(billed)}</b></div>
${job.notes.trim() ? `<div class="terms" style="font-size:14px"><h2>Notes</h2>${para(job.notes)}</div>` : ''}
${opts.photos?.length ? `<div class="photos">${opts.photos.map((p) => `<img src="${esc(p)}">`).join('')}</div>` : ''}
${biz.terms.trim() ? `<div class="terms muted"><h2>Terms</h2>${para(biz.terms)}</div>` : ''}
${job.signature ? `<div class="sign"><svg viewBox="0 0 300 120"><path d="${esc(job.signature.path)}" fill="none" stroke="#16201c" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>Accepted by ${esc(job.signature.name.trim() || c.name.trim() || 'customer')}, ${longDate(job.signature.at)}</div>` : ''}
${opts.branded ? '<footer>Quoted with Haulworth for iPhone</footer>' : ''}
</body></html>`;
}
