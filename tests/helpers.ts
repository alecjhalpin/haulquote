import { DEFAULT_RATES, TRUCK_PRESETS, emptyLoad } from '../src/core/catalog';
import type { Business, Job, Load } from '../src/core/types';

export const truck = TRUCK_PRESETS[0]!; // 14.5 yd³, 9,800 lb
export const rates = DEFAULT_RATES;
export const load = (over: Partial<Load> = {}): Load => ({ ...emptyLoad(), ...over });
export const biz: Business = {
  name: 'Ace Hauling', phone: '(555) 010-0100', email: '', license: '', terms: 'Pay on completion.', validDays: 14,
};
export const job = (over: Partial<Job> = {}): Job => ({
  id: 'j1', number: 1, createdAt: new Date(2026, 5, 10).getTime(), updatedAt: 0, status: 'quoted',
  customer: { name: 'Dana Reed', phone: '', email: '', address: '' }, notes: '',
  load: load({ piles: [{ material: 'household', yards: 7 }] }), truck, rates, photos: [],
  signature: null, actuals: null, lostReason: null, closedAt: null, ...over,
});
