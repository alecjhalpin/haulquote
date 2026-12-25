import { itemById, materialById } from './catalog';
import type { Estimate, Load, PriceBasis, Rates, Truck, Verdict } from './types';

const CUFT_PER_YARD = 27;
const EPS = 1e-6;

/** Crew-minutes to load one cubic yard, or one ton, whichever takes longer. */
const CREW_MIN_PER_YARD = 12;
const CREW_MIN_PER_TON = 90;
const SETUP_HOURS = 0.25;
const DUMP_HOURS = 0.5;
const AVG_MPH = 30;
const MIN_DUMP_SHARE = 0.25;

export const capacityYards = (t: Truck): number =>
  Math.max(0.1, (t.length * t.width * t.height) / CUFT_PER_YARD);

const up5 = (n: number) => Math.ceil((n - EPS) / 5) * 5;
const upQuarter = (n: number) => Math.ceil((n - EPS) * 4) / 4;

/** Price for a share of one or more trucks, sliding between the eighth-truck prices. */
export function priceForFill(fill: number, rates: Rates): number {
  if (fill <= 0) return 0;
  const full = rates.tiers[7] ?? rates.minimum;
  const whole = Math.floor(fill + EPS);
  const rest = Math.max(0, fill - whole);
  if (rest < EPS) return whole * full;
  const pos = rest * 8;
  const lowIdx = Math.floor(pos);
  const low = lowIdx === 0 ? rates.minimum : (rates.tiers[lowIdx - 1] ?? full);
  const high = rates.tiers[Math.min(lowIdx, 7)] ?? full;
  const part = low + (high - low) * (pos - lowIdx);
  // Going over by a little still means another trip, so it costs at least a minimum.
  return whole * full + Math.max(part, rates.minimum);
}

export function estimate(load: Load, truck: Truck, rates: Rates): Estimate {
  let yards = 0;
  let lbs = 0;
  let itemSurcharge = 0;
  let itemDumpFees = 0;

  for (const p of load.piles) {
    if (p.yards <= 0) continue;
    yards += p.yards;
    lbs += p.yards * materialById(p.material).lbsPerYard;
  }
  for (const [id, qty] of Object.entries(load.items)) {
    const it = itemById(id);
    if (!it || qty <= 0) continue;
    yards += (it.cuft * qty) / CUFT_PER_YARD;
    lbs += it.lbs * qty;
    itemSurcharge += it.surcharge * qty;
    itemDumpFees += it.dumpFee * qty;
  }

  const volumeFill = yards / capacityYards(truck);
  const weightFill = lbs / Math.max(1, truck.payloadLbs);
  const fill = Math.max(volumeFill, weightFill);
  const isEmpty = fill < EPS;
  const loads = isEmpty ? 0 : Math.max(1, Math.ceil(fill - EPS));

  const crew = Math.max(1, load.crew ?? rates.crew);
  const share = rates.shareDump && fill < 1 ? Math.max(fill, MIN_DUMP_SHARE) : 1;
  const usualMiles = Math.max(0, rates.miles - Math.min(rates.miles, rates.dumpRunMiles) * (1 - share));
  const miles = isEmpty
    ? 0
    : (load.miles ?? usualMiles) + Math.max(0, loads - 1) * rates.dumpRunMiles;
  const tons = lbs / 2000;
  const autoHours = isEmpty
    ? 0
    : upQuarter(
        SETUP_HOURS +
          Math.max(yards * CREW_MIN_PER_YARD, tons * CREW_MIN_PER_TON) / 60 / crew +
          loads * share * DUMP_HOURS +
          miles / AVG_MPH,
      );
  const hours = isEmpty ? 0 : (load.hours ?? autoHours);

  const { mode, rate, minimum: gate } = rates.disposal;
  const measured = mode === 'ton' ? tons * rate : mode === 'yard' ? yards * rate : loads * share * rate;
  const disposal = isEmpty ? 0 : Math.max(measured, loads * share * gate) + itemDumpFees;
  const labor = crew * hours * rates.wage;
  const truckCost = miles * rates.perMile;
  const cost = labor + disposal + truckCost;

  let adders = 0;
  for (const a of rates.adders) adders += a.price * Math.max(0, load.adders[a.id] ?? 0);

  const base = priceForFill(fill, rates);
  const listed = base + itemSurcharge + adders;
  const margin = Math.min(0.9, Math.max(0, rates.minMargin));
  const floor = isEmpty ? 0 : up5(cost / (1 - margin));

  let basis: PriceBasis;
  if (isEmpty) basis = 'empty';
  else if (floor > up5(listed)) basis = 'margin';
  else if (base <= rates.minimum + EPS) basis = 'minimum';
  else if (weightFill > volumeFill + EPS) basis = 'weight';
  else basis = 'volume';

  const suggested = isEmpty ? 0 : Math.max(up5(listed), floor);
  const price = isEmpty ? 0 : (load.price ?? suggested);
  const profit = price - cost;
  const verdict: Verdict = profit < -EPS ? 'loss' : price < floor ? 'thin' : 'good';

  return {
    yards,
    lbs,
    volumeFill,
    weightFill,
    fill,
    loads,
    loadLine: weightFill > EPS ? volumeFill / weightFill : null,
    crew,
    hours,
    miles,
    cost: { labor, disposal, truck: truckCost, total: cost },
    parts: { base, items: itemSurcharge, adders },
    basis,
    suggested,
    floor,
    price,
    profit,
    margin: price > 0 ? profit / price : 0,
    verdict,
  };
}
