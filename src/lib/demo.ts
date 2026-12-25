import { DEFAULT_RATES, TRUCK_PRESETS, emptyLoad } from '../core/catalog';
import type { Actuals, Job, JobStatus, Load } from '../core/types';
import { db } from '../store/db';
import { useStore } from '../store/store';
import { quoteHtml } from '../core/quote';
import { samplePdf } from './share';

/**
 * Sample jobs for App Store screenshots and automated screen tests. Compiled in
 * only when EXPO_PUBLIC_DEMO=1; the release build strips it (CI checks that).
 */
export function startDemo(): void {
  if (process.env.EXPO_PUBLIC_DEMO === '1') {
    if (db.get('demo') === '1') return;
    seed();
    db.set('demo', '1');
  }
}

function seed() {
  const day = 86_400_000;
  const now = Date.now();
  const jobs: Record<string, Job> = {};
  let number = 0;
  const add = (
    name: string, address: string, daysAgo: number, status: JobStatus, load: Partial<Load>, actuals: Actuals | null = null,
  ) => {
    number += 1;
    const at = now - daysAgo * day;
    const id = `demo${number}`;
    jobs[id] = {
      id, number, createdAt: at, updatedAt: at, status, notes: '',
      customer: { name, phone: `(555) 010-01${String(10 + number)}`, email: '', address },
      load: { ...emptyLoad(), ...load }, truck: TRUCK_PRESETS[0]!, rates: DEFAULT_RATES, photos: [], signature: null,
      actuals, lostReason: status === 'lost' ? 'price' : null, closedAt: actuals ? at + day / 2 : null,
    };
  };
  const h = (yards: number) => ({ piles: [{ material: 'household' as const, yards }] });
  const c = (yards: number) => ({ piles: [{ material: 'construction' as const, yards }] });
  add('Priya Nair', '88 Alder Ct', 160, 'paid', h(9), { disposal: 96, hours: 3, collected: 465 });
  add('Owen Clarke', '14 Ridge Rd', 131, 'paid', h(14), { disposal: 150, hours: 4, collected: 675 });
  add('Lena Fischer', '301 Mill St', 126, 'paid', c(8), { disposal: 148, hours: 3.5, collected: 520 });
  add('Sam Okafor', '77 Bay Ave', 97, 'paid', h(14.5), { disposal: 162, hours: 3.5, collected: 675 });
  add('Grace Lin', '9 Orchard Way', 92, 'paid', h(12), { disposal: 128, hours: 3, collected: 590 });
  add('Tom Becker', '52 Lakeview Dr', 66, 'paid', c(10), { disposal: 190, hours: 4, collected: 610 });
  add('Ana Duarte', '18 Cedar Ln', 61, 'paid', h(14), { disposal: 155, hours: 3, collected: 675 });
  add('Jo Whitfield', '240 Elm St', 58, 'paid', h(8), { disposal: 92, hours: 2.5, collected: 430 });
  add('Ray Santos', '6 Quarry Rd', 34, 'paid', { piles: [{ material: 'concrete', yards: 3 }] }, { disposal: 215, hours: 3.5, collected: 615 });
  add('Mei Tanaka', '119 Harbor Blvd', 30, 'paid', h(14.5), { disposal: 160, hours: 3.5, collected: 675 });
  add('Carl Jensen', '33 Prospect St', 24, 'lost', h(11));
  add('Nadia Rahman', '70 Summit Ave', 12, 'paid', h(13), { disposal: 142, hours: 3, collected: 635 });
  add('Will Porter', '415 Birch St', 9, 'paid', c(9), { disposal: 172, hours: 3.5, collected: 560 });
  add('Hugo Marin', '27 Garden Pl', 6, 'paid', h(14.5), { disposal: 158, hours: 3.25, collected: 675 });
  add('Ellie Brandt', '12 Foundry Ln', 2, 'done', h(10), { disposal: 112, hours: 2.75, collected: 505 });
  add('Marcus Webb', '1408 Tamarind Ave', 1, 'booked', { piles: [{ material: 'shingles', yards: 6 }], adders: { carry: 1 } });
  add('Dana Reed', '512 Willow St', 0, 'quoted', { piles: [{ material: 'household', yards: 5 }], items: { sofa: 1, mattress: 2, fridge: 1 }, adders: { stairs: 1 } });
  for (const j of Object.values(jobs)) db.set(`job:${j.id}`, JSON.stringify(j));
  const settings = {
    ...useStore.getState().settings, onboarded: true, nextNumber: number + 1, pro: true, quotesUsed: number,
    business: { ...useStore.getState().settings.business, name: 'Northside Hauling', phone: '(555) 010-0142' },
  };
  db.set('settings', JSON.stringify(settings));
  useStore.setState({ jobs, settings });
  const last = jobs[`demo${number}`];
  if (last) void samplePdf(quoteHtml(last, settings.business, { branded: false })).catch(console.error);
}
