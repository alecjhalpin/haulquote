import type { Adder, CatalogItem, Load, Material, MaterialId, Rates, Truck } from './types';

/**
 * Loose densities. Household, yard, construction and shingle figures follow the
 * EPA's 2016 volume-to-weight conversion factors. Concrete and dirt sit at the
 * heavy end on purpose: guessing light on those is how trailers get overloaded.
 */
export const MATERIALS: Material[] = [
  { id: 'household', name: 'Household', lbsPerYard: 275, heavy: false },
  { id: 'furniture', name: 'Furniture', lbsPerYard: 160, heavy: false },
  { id: 'yard', name: 'Yard waste', lbsPerYard: 250, heavy: false },
  { id: 'wood', name: 'Lumber', lbsPerYard: 300, heavy: false },
  { id: 'construction', name: 'Construction', lbsPerYard: 484, heavy: false },
  { id: 'drywall', name: 'Drywall', lbsPerYard: 500, heavy: false },
  { id: 'shingles', name: 'Shingles', lbsPerYard: 731, heavy: true },
  { id: 'concrete', name: 'Concrete', lbsPerYard: 2000, heavy: true },
  { id: 'dirt', name: 'Dirt', lbsPerYard: 2000, heavy: true },
];

export const materialById = (id: MaterialId): Material =>
  MATERIALS.find((m) => m.id === id) ?? MATERIALS[0]!;

const item = (
  id: string,
  name: string,
  group: CatalogItem['group'],
  cuft: number,
  lbs: number,
  surcharge = 0,
  dumpFee = 0,
): CatalogItem => ({ id, name, group, cuft, lbs, surcharge, dumpFee });

export const ITEMS: CatalogItem[] = [
  item('sofa', 'Sofa', 'Furniture', 50, 180),
  item('sectional', 'Sectional', 'Furniture', 100, 350),
  item('loveseat', 'Loveseat', 'Furniture', 36, 130),
  item('recliner', 'Recliner', 'Furniture', 30, 110),
  item('sleeper', 'Sleeper sofa', 'Furniture', 55, 280, 25),
  item('mattress', 'Mattress', 'Furniture', 28, 80, 25, 15),
  item('boxspring', 'Box spring', 'Furniture', 28, 65, 25, 15),
  item('bedframe', 'Bed frame', 'Furniture', 12, 90),
  item('dresser', 'Dresser', 'Furniture', 25, 150),
  item('table', 'Dining table', 'Furniture', 22, 120),
  item('chair', 'Chair', 'Furniture', 6, 18),
  item('desk', 'Desk', 'Furniture', 25, 130),
  item('bookcase', 'Bookcase', 'Furniture', 16, 90),
  item('fridge', 'Refrigerator', 'Appliances', 45, 260, 35, 20),
  item('freezer', 'Chest freezer', 'Appliances', 32, 150, 35, 20),
  item('washer', 'Washer', 'Appliances', 18, 170),
  item('dryer', 'Dryer', 'Appliances', 18, 125),
  item('stove', 'Stove', 'Appliances', 18, 160),
  item('dishwasher', 'Dishwasher', 'Appliances', 13, 80),
  item('waterheater', 'Water heater', 'Appliances', 14, 130),
  item('windowac', 'Window AC', 'Appliances', 5, 60, 25, 20),
  item('tv', 'Flat TV', 'Appliances', 5, 40, 15, 10),
  item('crt', 'Tube TV', 'Appliances', 15, 120, 35, 25),
  item('grill', 'Grill', 'Outdoor', 20, 120),
  item('pushmower', 'Push mower', 'Outdoor', 12, 85),
  item('ridingmower', 'Riding mower', 'Outdoor', 50, 450, 50),
  item('swingset', 'Swing set', 'Outdoor', 80, 250, 50),
  item('patioset', 'Patio set', 'Outdoor', 45, 130),
  item('tire', 'Tire', 'Outdoor', 4, 22, 12, 6),
  item('shed', 'Small shed', 'Outdoor', 110, 700, 150),
  item('toilet', 'Toilet', 'Fixtures', 6, 90),
  item('tub', 'Bathtub', 'Fixtures', 18, 80),
  item('irontub', 'Cast iron tub', 'Fixtures', 18, 300, 50),
  item('vanity', 'Vanity', 'Fixtures', 14, 100),
  item('door', 'Door', 'Fixtures', 5, 50),
  item('carpet', 'Carpet, one room', 'Fixtures', 12, 85),
  item('trashbag', 'Trash bag', 'Bags & boxes', 4, 20),
  item('contractorbag', 'Contractor bag', 'Bags & boxes', 6, 40),
  item('box', 'Moving box', 'Bags & boxes', 3, 28),
  item('tote', 'Storage tote', 'Bags & boxes', 4, 35),
  item('pallet', 'Pallet', 'Bags & boxes', 6, 40),
  item('hottub', 'Hot tub', 'Specialty', 150, 800, 200),
  item('piano', 'Upright piano', 'Specialty', 40, 500, 150),
  item('pooltable', 'Pool table', 'Specialty', 45, 800, 150),
  item('treadmill', 'Treadmill', 'Specialty', 30, 250),
  item('safe', 'Gun safe', 'Specialty', 20, 600, 100),
  item('filecabinet', 'File cabinet', 'Specialty', 12, 100),
];

const ITEM_INDEX = new Map(ITEMS.map((i) => [i.id, i]));
export const itemById = (id: string): CatalogItem | undefined => ITEM_INDEX.get(id);

export const TRUCK_PRESETS: Truck[] = [
  { id: 'dump14', name: '14 ft dump trailer', length: 14, width: 7, height: 4, payloadLbs: 9800 },
  { id: 'dump12', name: '12 ft dump trailer', length: 12, width: 6, height: 4, payloadLbs: 7000 },
  { id: 'junktruck', name: 'Junk truck', length: 12, width: 7.5, height: 4.5, payloadLbs: 6000 },
  { id: 'box16', name: '16 ft box truck', length: 16, width: 7.5, height: 6.5, payloadLbs: 5500 },
  { id: 'utility', name: 'Utility trailer', length: 10, width: 6, height: 2, payloadLbs: 2000 },
  { id: 'pickup', name: 'Pickup bed', length: 6.5, width: 5, height: 2.5, payloadLbs: 1500 },
];

export const DEFAULT_ADDERS: Adder[] = [
  { id: 'stairs', name: 'Flight of stairs', price: 25 },
  { id: 'carry', name: 'Long carry', price: 35 },
  { id: 'takeapart', name: 'Take apart', price: 50 },
  { id: 'sameday', name: 'Same day', price: 50 },
];

const round5 = (n: number) => Math.round(n / 5) * 5;

/** Fill in a price for every eighth of a truck from the two numbers haulers know. */
export function buildTiers(minimum: number, full: number): number[] {
  const top = Math.max(minimum, full);
  const tiers = Array.from({ length: 8 }, (_, i) => {
    const x = ((i + 1) / 8 - 1 / 16) / (1 - 1 / 16);
    return round5(minimum + (top - minimum) * Math.pow(x, 0.95));
  });
  tiers[7] = top;
  return tiers;
}

export const DEFAULT_RATES: Rates = {
  minimum: 125,
  tiers: buildTiers(125, 675),
  disposal: { mode: 'ton', rate: 65, minimum: 35 },
  wage: 20,
  crew: 2,
  perMile: 0.9,
  miles: 30,
  dumpRunMiles: 15,
  shareDump: true,
  minMargin: 0.4,
  taxPct: 0,
  adders: DEFAULT_ADDERS,
};

export const emptyLoad = (): Load => ({
  piles: [],
  items: {},
  adders: {},
  crew: null,
  hours: null,
  miles: null,
  price: null,
});
