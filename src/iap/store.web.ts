import { MONTHLY, YEARLY, type Store } from './plans';

/** Browser stand-in for screen tests. The iPhone build uses store.ts and real StoreKit. */
export const store: Store = {
  start: () => () => undefined,
  check: async () => null,
  plans: async () => [
    { id: YEARLY, price: '$79.99', amount: 79.99, currency: 'USD', period: 'year', trialDays: 7 },
    { id: MONTHLY, price: '$9.99', amount: 9.99, currency: 'USD', period: 'month', trialDays: 0 },
  ],
  buy: async () => 'purchased',
  restore: async () => false,
  manage: async () => undefined,
};
