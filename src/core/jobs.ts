import { estimate } from './pricing';
import type { Estimate, Job, JobStatus } from './types';

export const jobEstimate = (job: Job): Estimate => estimate(job.load, job.truck, job.rates);

const cents = (n: number) => Math.round(n * 100) / 100;

export function jobTotals(job: Job): { price: number; tax: number; total: number } {
  const { price } = jobEstimate(job);
  const tax = cents((price * job.rates.taxPct) / 100);
  return { price, tax, total: cents(price + tax) };
}

/** Real numbers once the job is closed out, the estimate until then. */
export function jobResult(job: Job): { revenue: number; cost: number; profit: number; actual: boolean } {
  const est = jobEstimate(job);
  if (!job.actuals) {
    return { revenue: est.price, cost: est.cost.total, profit: est.profit, actual: false };
  }
  const labor = est.crew * job.actuals.hours * job.rates.wage;
  const cost = labor + job.actuals.disposal + est.cost.truck;
  // Collected includes sales tax, which was never the hauler's money.
  const revenue = job.actuals.collected / (1 + job.rates.taxPct / 100);
  return { revenue, cost, profit: revenue - cost, actual: true };
}

export const STATUS_LABEL: Record<JobStatus, string> = {
  quoted: 'Quoted',
  booked: 'Booked',
  done: 'Unpaid',
  paid: 'Paid',
  lost: 'Lost',
};

export const isWon = (s: JobStatus): boolean => s === 'booked' || s === 'done' || s === 'paid';

export interface Report {
  jobs: number;
  revenue: number;
  cost: number;
  profit: number;
  margin: number;
  averageTicket: number;
  owed: number;
  won: number;
  lost: number;
  /** Null until something has been won or lost. */
  winRate: number | null;
  /** Actual dump spend ÷ estimated, over closed jobs. Null until there are three. */
  dumpDrift: number | null;
}

const MIN_JOBS_FOR_DRIFT = 3;

export function report(all: Job[], from: number, to: number): Report {
  const closed = all.filter(
    (j) =>
      (j.status === 'done' || j.status === 'paid') &&
      j.closedAt !== null &&
      j.closedAt >= from &&
      j.closedAt < to,
  );
  let revenue = 0;
  let cost = 0;
  for (const j of closed) {
    const r = jobResult(j);
    revenue += r.revenue;
    cost += r.cost;
  }
  const owed = all
    .filter((j) => j.status === 'done')
    .reduce((sum, j) => sum + (j.actuals?.collected ?? jobTotals(j).total), 0);

  const quoted = all.filter((j) => j.createdAt >= from && j.createdAt < to);
  const won = quoted.filter((j) => isWon(j.status)).length;
  const lost = quoted.filter((j) => j.status === 'lost').length;

  const measured = all.filter((j) => j.actuals && jobEstimate(j).cost.disposal > 0);
  let dumpDrift: number | null = null;
  if (measured.length >= MIN_JOBS_FOR_DRIFT) {
    const real = measured.reduce((s, j) => s + (j.actuals?.disposal ?? 0), 0);
    const guess = measured.reduce((s, j) => s + jobEstimate(j).cost.disposal, 0);
    dumpDrift = real / guess;
  }

  return {
    jobs: closed.length,
    revenue,
    cost,
    profit: revenue - cost,
    margin: revenue > 0 ? (revenue - cost) / revenue : 0,
    averageTicket: closed.length ? revenue / closed.length : 0,
    owed,
    won,
    lost,
    winRate: won + lost > 0 ? won / (won + lost) : null,
    dumpDrift,
  };
}

const startOfMonth = (now: number, back = 0) => {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth() - back, 1).getTime();
};

export type Period = 'month' | 'last' | 'year';
export function periodRange(p: Period, now: number): [number, number] {
  if (p === 'month') return [startOfMonth(now), Number.POSITIVE_INFINITY];
  if (p === 'last') return [startOfMonth(now, 1), startOfMonth(now)];
  return [new Date(new Date(now).getFullYear(), 0, 1).getTime(), Number.POSITIVE_INFINITY];
}

export function monthlyProfit(all: Job[], now: number, months = 6): { start: number; profit: number }[] {
  return Array.from({ length: months }, (_, i) => {
    const back = months - 1 - i;
    const start = startOfMonth(now, back);
    const end = back === 0 ? Number.POSITIVE_INFINITY : startOfMonth(now, back - 1);
    return { start, profit: report(all, start, end).profit };
  });
}

/** Quotes text safely, and stops spreadsheet apps from running cells as formulas. */
function csvCell(v: string | number): string {
  if (typeof v === 'number') return String(cents(v));
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function jobsCsv(all: Job[]): string {
  const head = [
    'Job', 'Created', 'Closed', 'Status', 'Customer', 'Phone', 'Address',
    'Yards', 'Pounds', 'Price', 'Tax', 'Collected', 'Dump cost', 'Labor cost', 'Truck cost', 'Profit', 'Basis',
  ];
  const day = (ms: number | null) => {
    if (ms === null) return '';
    const d = new Date(ms);
    const p2 = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  };
  const rows = [...all]
    .sort((a, b) => a.number - b.number)
    .map((j) => {
      const e = jobEstimate(j);
      const t = jobTotals(j);
      const r = jobResult(j);
      return [
        j.number, day(j.createdAt), day(j.closedAt), STATUS_LABEL[j.status],
        j.customer.name, j.customer.phone, j.customer.address,
        e.yards, Math.round(e.lbs), t.price, t.tax,
        j.status === 'paid' ? (j.actuals?.collected ?? t.total) : 0,
        j.actuals?.disposal ?? e.cost.disposal,
        j.actuals ? e.crew * j.actuals.hours * j.rates.wage : e.cost.labor,
        e.cost.truck, r.profit, r.actual ? 'Actual' : 'Estimated',
      ].map(csvCell);
    });
  return [head.map(csvCell), ...rows].map((r) => r.join(',')).join('\r\n');
}
