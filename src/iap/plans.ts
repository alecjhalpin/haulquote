export const MONTHLY = 'haulworth_pro_monthly';
export const YEARLY = 'haulworth_pro_yearly';
export const PLAN_IDS = [YEARLY, MONTHLY];

export interface Plan {
  id: string;
  /** Localized by the App Store, e.g. "$79.99". */
  price: string;
  amount: number | null;
  currency: string;
  period: 'month' | 'year';
  /** Free days before the first charge, for people who still qualify. */
  trialDays: number;
}

export type BuyResult = 'purchased' | 'cancelled' | 'pending';

export interface Store {
  /** Listens for purchases made here, on another device, or approved later. */
  start: (onChange: (pro: boolean) => void) => () => void;
  /** Null when the App Store could not be asked. */
  check: () => Promise<boolean | null>;
  plans: () => Promise<Plan[]>;
  buy: (id: string) => Promise<BuyResult>;
  restore: () => Promise<boolean>;
  manage: () => Promise<void>;
}
