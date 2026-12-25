import { DEFAULT_RATES, ITEMS, MATERIALS, TRUCK_PRESETS, buildTiers, emptyLoad } from '../core/catalog';
import type { Business, Job, JobStatus, Load, LostReason, Rates, Truck } from '../core/types';

export interface Settings {
  onboarded: boolean;
  business: Business;
  trucks: Truck[];
  activeTruckId: string;
  rates: Rates;
  nextNumber: number;
  /** Quotes ever saved. Deleting one does not hand back a free quote. */
  quotesUsed: number;
  /** Last answer from the App Store, so Pro keeps working with no signal. */
  pro: boolean;
  askedForReview: boolean;
}

export interface Draft {
  load: Load;
  editing: string | null;
}

export const FREE_QUOTES = 5;

export const DEFAULT_TERMS =
  'Price covers loading, hauling and disposal of the items listed. Paint, chemicals, asbestos and other hazardous waste are not included. Payment is due when the job is done.';

export const defaultSettings = (): Settings => ({
  onboarded: false,
  business: { name: '', phone: '', email: '', license: '', terms: DEFAULT_TERMS, validDays: 14 },
  trucks: [TRUCK_PRESETS[0]!],
  activeTruckId: TRUCK_PRESETS[0]!.id,
  rates: DEFAULT_RATES,
  nextNumber: 1,
  quotesUsed: 0,
  pro: false,
  askedForReview: false,
});

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);
const num = (v: unknown, fallback: number, min = 0, max = 1e7): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
const numOrNull = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null;
const counts = (v: unknown): Record<string, number> =>
  isObj(v)
    ? Object.fromEntries(
        Object.entries(v).filter((e): e is [string, number] => typeof e[1] === 'number' && e[1] > 0),
      )
    : {};

const MATERIAL_IDS = new Set<string>(MATERIALS.map((m) => m.id));
const ITEM_IDS = new Set(ITEMS.map((i) => i.id));

export function readLoad(v: unknown): Load {
  if (!isObj(v)) return emptyLoad();
  const piles = Array.isArray(v.piles) ? v.piles : [];
  return {
    piles: piles.flatMap((p) =>
      isObj(p) && MATERIAL_IDS.has(str(p.material)) && num(p.yards, 0) > 0
        ? [{ material: p.material as Load['piles'][number]['material'], yards: num(p.yards, 0, 0, 1000) }]
        : [],
    ),
    items: Object.fromEntries(Object.entries(counts(v.items)).filter(([id]) => ITEM_IDS.has(id))),
    adders: counts(v.adders),
    crew: numOrNull(v.crew),
    hours: numOrNull(v.hours),
    miles: numOrNull(v.miles),
    price: numOrNull(v.price),
  };
}

export function readTruck(v: unknown): Truck | null {
  if (!isObj(v) || !str(v.id)) return null;
  const base = TRUCK_PRESETS[0]!;
  return {
    id: str(v.id),
    name: str(v.name, base.name),
    length: num(v.length, base.length, 0.5, 60),
    width: num(v.width, base.width, 0.5, 12),
    height: num(v.height, base.height, 0.5, 14),
    payloadLbs: num(v.payloadLbs, base.payloadLbs, 50, 100000),
  };
}

export function readRates(v: unknown): Rates {
  const d = DEFAULT_RATES;
  if (!isObj(v)) return d;
  const minimum = num(v.minimum, d.minimum);
  const tiers =
    Array.isArray(v.tiers) && v.tiers.length === 8 && v.tiers.every((t) => typeof t === 'number' && t >= 0)
      ? (v.tiers as number[])
      : buildTiers(minimum, 675);
  const disposal = isObj(v.disposal) ? v.disposal : {};
  const mode = disposal.mode;
  return {
    minimum,
    tiers,
    disposal: {
      mode: mode === 'yard' || mode === 'load' ? mode : 'ton',
      rate: num(disposal.rate, d.disposal.rate),
      minimum: num(disposal.minimum, d.disposal.minimum),
    },
    wage: num(v.wage, d.wage),
    crew: num(v.crew, d.crew, 1, 20),
    perMile: num(v.perMile, d.perMile),
    miles: num(v.miles, d.miles),
    dumpRunMiles: num(v.dumpRunMiles, d.dumpRunMiles),
    shareDump: typeof v.shareDump === 'boolean' ? v.shareDump : d.shareDump,
    minMargin: num(v.minMargin, d.minMargin, 0, 0.9),
    taxPct: num(v.taxPct, d.taxPct, 0, 30),
    adders: Array.isArray(v.adders)
      ? v.adders.flatMap((a) =>
          isObj(a) && str(a.id) ? [{ id: str(a.id), name: str(a.name, 'Extra'), price: num(a.price, 0) }] : [],
        )
      : d.adders,
  };
}

const STATUSES: JobStatus[] = ['quoted', 'booked', 'done', 'paid', 'lost'];
const REASONS: LostReason[] = ['price', 'timing', 'competitor', 'ghosted'];

export function readJob(v: unknown): Job | null {
  if (!isObj(v) || !str(v.id)) return null;
  const truck = readTruck(v.truck);
  if (!truck) return null;
  const c = isObj(v.customer) ? v.customer : {};
  const s = isObj(v.signature) ? v.signature : null;
  const a = isObj(v.actuals) ? v.actuals : null;
  const created = num(v.createdAt, Date.now(), 0, 1e14);
  return {
    id: str(v.id),
    number: num(v.number, 0),
    createdAt: created,
    updatedAt: num(v.updatedAt, created, 0, 1e14),
    status: STATUSES.find((x) => x === v.status) ?? 'quoted',
    customer: { name: str(c.name), phone: str(c.phone), email: str(c.email), address: str(c.address) },
    notes: str(v.notes),
    load: readLoad(v.load),
    truck,
    rates: readRates(v.rates),
    photos: Array.isArray(v.photos) ? v.photos.filter((p): p is string => typeof p === 'string') : [],
    signature:
      s && /^[MLml0-9 .,-]*$/.test(str(s.path)) && str(s.path)
        ? { path: str(s.path), name: str(s.name), at: num(s.at, created, 0, 1e14) }
        : null,
    actuals: a
      ? { disposal: num(a.disposal, 0), hours: num(a.hours, 0), collected: num(a.collected, 0) }
      : null,
    lostReason: REASONS.find((x) => x === v.lostReason) ?? null,
    closedAt: typeof v.closedAt === 'number' ? v.closedAt : null,
  };
}

export function readSettings(v: unknown): Settings {
  const d = defaultSettings();
  if (!isObj(v)) return d;
  const b = isObj(v.business) ? v.business : {};
  const trucks = (Array.isArray(v.trucks) ? v.trucks : [])
    .map(readTruck)
    .filter((t): t is Truck => t !== null);
  const list = trucks.length ? trucks : d.trucks;
  return {
    onboarded: v.onboarded === true,
    business: {
      name: str(b.name),
      phone: str(b.phone),
      email: str(b.email),
      license: str(b.license),
      terms: str(b.terms, DEFAULT_TERMS),
      validDays: num(b.validDays, 14, 1, 365),
    },
    trucks: list,
    activeTruckId: list.some((t) => t.id === v.activeTruckId) ? str(v.activeTruckId) : list[0]!.id,
    rates: readRates(v.rates),
    nextNumber: num(v.nextNumber, 1, 1),
    quotesUsed: num(v.quotesUsed, 0),
    pro: v.pro === true,
    askedForReview: v.askedForReview === true,
  };
}

export interface Backup {
  app: 'haulworth';
  version: 1;
  savedAt: number;
  settings: Settings;
  jobs: Job[];
}

export const makeBackup = (settings: Settings, jobs: Job[]): string =>
  JSON.stringify({ app: 'haulworth', version: 1, savedAt: Date.now(), settings, jobs } satisfies Backup);

/** Throws with a message meant for the user when the file is not a Haulworth backup. */
export function readBackup(text: string): { settings: Settings; jobs: Job[] } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    raw = null;
  }
  if (!isObj(raw) || raw.app !== 'haulworth' || !Array.isArray(raw.jobs)) {
    throw new Error("That file isn't a Haulworth backup. Pick the .json file you saved from Setup.");
  }
  return {
    settings: readSettings(raw.settings),
    jobs: raw.jobs.map(readJob).filter((j): j is Job => j !== null),
  };
}
