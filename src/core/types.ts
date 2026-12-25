export type MaterialId =
  | 'household'
  | 'furniture'
  | 'yard'
  | 'wood'
  | 'construction'
  | 'drywall'
  | 'shingles'
  | 'concrete'
  | 'dirt';

export interface Material {
  id: MaterialId;
  name: string;
  /** Loose pounds per cubic yard, as it lands in a truck. */
  lbsPerYard: number;
  heavy: boolean;
}

export interface CatalogItem {
  id: string;
  name: string;
  group: 'Furniture' | 'Appliances' | 'Outdoor' | 'Fixtures' | 'Bags & boxes' | 'Specialty';
  cuft: number;
  lbs: number;
  /** Added to the customer's price, on top of the space it takes. */
  surcharge: number;
  /** What the dump charges you for this item, on top of tonnage. */
  dumpFee: number;
}

export interface Truck {
  id: string;
  name: string;
  /** Inside dimensions in feet. */
  length: number;
  width: number;
  height: number;
  payloadLbs: number;
}

export interface Adder {
  id: string;
  name: string;
  price: number;
}

export type DisposalMode = 'ton' | 'yard' | 'load';

export interface Rates {
  /** Smallest amount you will show up for. */
  minimum: number;
  /** Prices for 1/8, 2/8 … 8/8 of a truck. Always eight entries. */
  tiers: number[];
  disposal: { mode: DisposalMode; rate: number; minimum: number };
  wage: number;
  crew: number;
  perMile: number;
  /** Usual round trip: yard → job → dump → yard. */
  miles: number;
  /** The dump leg of that trip, and what each extra dump run adds. */
  dumpRunMiles: number;
  /** Part loads ride with other jobs, so they carry only a share of the dump run. */
  shareDump: boolean;
  /** 0–0.9. Quotes never drop below the price that keeps this margin. */
  minMargin: number;
  taxPct: number;
  adders: Adder[];
}

export interface Pile {
  material: MaterialId;
  yards: number;
}

export interface Load {
  piles: Pile[];
  /** catalog item id → quantity */
  items: Record<string, number>;
  /** adder id → quantity */
  adders: Record<string, number>;
  crew: number | null;
  hours: number | null;
  miles: number | null;
  /** Price typed by the user. Null means use the suggested price. */
  price: number | null;
}

export type PriceBasis = 'empty' | 'minimum' | 'volume' | 'weight' | 'margin';
export type Verdict = 'good' | 'thin' | 'loss';

export interface Estimate {
  yards: number;
  lbs: number;
  /** Share of the bed used by volume; 1 = one full truck. */
  volumeFill: number;
  /** Share of legal payload used; 1 = at the limit. */
  weightFill: number;
  /** The larger of the two: what the customer is really using. */
  fill: number;
  loads: number;
  /** Bed height (0–1+) where this mix hits the payload limit. Null when empty. */
  loadLine: number | null;
  crew: number;
  hours: number;
  miles: number;
  cost: { labor: number; disposal: number; truck: number; total: number };
  parts: { base: number; items: number; adders: number };
  basis: PriceBasis;
  suggested: number;
  /** Lowest price that keeps the minimum margin. */
  floor: number;
  price: number;
  profit: number;
  margin: number;
  verdict: Verdict;
}

export type JobStatus = 'quoted' | 'booked' | 'done' | 'paid' | 'lost';
export type LostReason = 'price' | 'timing' | 'competitor' | 'ghosted';

export interface Customer {
  name: string;
  phone: string;
  email: string;
  address: string;
}

export interface Signature {
  /** SVG path data drawn in a 300×120 box. */
  path: string;
  name: string;
  at: number;
}

export interface Actuals {
  disposal: number;
  hours: number;
  collected: number;
}

export interface Job {
  id: string;
  number: number;
  createdAt: number;
  updatedAt: number;
  status: JobStatus;
  customer: Customer;
  notes: string;
  load: Load;
  truck: Truck;
  rates: Rates;
  /** File names only: iOS moves the app folder on every update. */
  photos: string[];
  signature: Signature | null;
  actuals: Actuals | null;
  lostReason: LostReason | null;
  closedAt: number | null;
}

export interface Business {
  name: string;
  phone: string;
  email: string;
  license: string;
  terms: string;
  validDays: number;
}
