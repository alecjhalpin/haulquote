import { describe, expect, it } from 'vitest';
import { ITEMS, MATERIALS, TRUCK_PRESETS, buildTiers } from '../src/core/catalog';
import { capacityYards, estimate, priceForFill } from '../src/core/pricing';
import { load, rates, truck } from './helpers';

describe('tiers', () => {
  it('climb from the minimum to exactly the full price', () => {
    const t = buildTiers(125, 675);
    expect(t).toHaveLength(8);
    expect(t[7]).toBe(675);
    expect(t[0]!).toBeGreaterThanOrEqual(125);
    for (let i = 1; i < 8; i++) expect(t[i]!).toBeGreaterThan(t[i - 1]!);
  });
  it('survives a full price below the minimum', () => {
    expect(new Set(buildTiers(300, 100))).toEqual(new Set([300]));
  });
  it('never falls as the load grows, through several trucks', () => {
    let last = 0;
    for (let f = 0.01; f < 4; f += 0.01) {
      const p = priceForFill(f, rates);
      expect(p).toBeGreaterThanOrEqual(last - 1e-9);
      last = p;
    }
  });
  it('lands on the listed price at each eighth', () => {
    rates.tiers.forEach((t, i) => expect(priceForFill((i + 1) / 8, rates)).toBeCloseTo(t));
  });
});

describe('estimate', () => {
  it('is all zeros with nothing on the truck', () => {
    const e = estimate(load(), truck, rates);
    expect([e.price, e.cost.total, e.hours, e.loads, e.floor]).toEqual([0, 0, 0, 0, 0]);
    expect(e.basis).toBe('empty');
    expect(e.loadLine).toBeNull();
  });
  it('prices household junk by volume', () => {
    const e = estimate(load({ piles: [{ material: 'household', yards: capacityYards(truck) / 2 }] }), truck, rates);
    expect(e.basis).toBe('volume');
    expect(e.suggested).toBe(rates.tiers[3]);
    expect(e.verdict).toBe('good');
  });
  it('prices concrete by weight, well above the volume price', () => {
    const yards = capacityYards(truck) / 4;
    const junk = estimate(load({ piles: [{ material: 'household', yards }] }), truck, rates);
    const slab = estimate(load({ piles: [{ material: 'concrete', yards }] }), truck, rates);
    expect(slab.weightFill).toBeGreaterThan(slab.volumeFill);
    expect(slab.suggested).toBeGreaterThan(junk.suggested * 2);
    expect(['weight', 'margin']).toContain(slab.basis);
  });
  it('drops the load line to where concrete hits payload', () => {
    const e = estimate(load({ piles: [{ material: 'concrete', yards: 1 }] }), truck, rates);
    expect(e.loadLine! * capacityYards(truck) * 2000).toBeCloseTo(truck.payloadLbs);
  });
  it('adds trips when weight, not space, runs out', () => {
    const e = estimate(load({ piles: [{ material: 'dirt', yards: 8 }] }), truck, rates);
    expect(e.volumeFill).toBeLessThan(1);
    expect(e.loads).toBe(2);
    expect(e.miles).toBe(rates.miles + rates.dumpRunMiles);
  });
  it('treats exactly one truck as one trip', () => {
    const e = estimate(load({ piles: [{ material: 'furniture', yards: capacityYards(truck) }] }), truck, rates);
    expect(e.loads).toBe(1);
  });
  it('lifts the price to protect margin when the dump is expensive', () => {
    const steep = { ...rates, disposal: { mode: 'ton' as const, rate: 200, minimum: 35 } };
    const e = estimate(load({ piles: [{ material: 'shingles', yards: 10 }] }), truck, steep);
    expect(e.basis).toBe('margin');
    expect(e.margin).toBeGreaterThanOrEqual(steep.minMargin - 1e-9);
  });
  it('charges the gate minimum and per-item dump fees', () => {
    const e = estimate(load({ items: { mattress: 2 } }), truck, { ...rates, shareDump: false });
    expect(e.cost.disposal).toBe(35 + 30);
    expect(e.parts.items).toBe(50);
  });
  it('lets small jobs share a dump run, but never a full truck', () => {
    const sofa = load({ items: { sofa: 1 } });
    const shared = estimate(sofa, truck, rates);
    const alone = estimate(sofa, truck, { ...rates, shareDump: false });
    expect(shared.cost.total).toBeLessThan(alone.cost.total);
    expect(shared.price).toBeGreaterThanOrEqual(rates.minimum);
    expect(shared.price).toBeLessThanOrEqual(200);
    const full = load({ piles: [{ material: 'household', yards: capacityYards(truck) }] });
    expect(estimate(full, truck, rates).cost).toEqual(estimate(full, truck, { ...rates, shareDump: false }).cost);
  });
  it('uses typed miles exactly', () => {
    expect(estimate(load({ items: { sofa: 1 }, miles: 42 }), truck, rates).miles).toBe(42);
  });
  it('costs never fall as a load grows', () => {
    let last = 0;
    for (let y = 0.2; y < 40; y += 0.2) {
      const c = estimate(load({ piles: [{ material: 'construction', yards: y }] }), truck, rates).cost.total;
      expect(c).toBeGreaterThanOrEqual(last - 1e-6);
      last = c;
    }
  });
  it('supports dumps that bill by the yard or by the load', () => {
    const l = load({ piles: [{ material: 'yard', yards: 10 }] });
    const by = (mode: 'yard' | 'load', rate: number) =>
      estimate(l, truck, { ...rates, shareDump: false, disposal: { mode, rate, minimum: 0 } }).cost.disposal;
    expect(by('yard', 12)).toBeCloseTo(120);
    expect(by('load', 90)).toBe(90);
  });
  it('calls out thin prices and losses', () => {
    const l = load({ piles: [{ material: 'household', yards: 7 }] });
    const e = estimate(l, truck, rates);
    expect(estimate({ ...l, price: e.floor }, truck, rates).verdict).toBe('good');
    expect(estimate({ ...l, price: e.floor - 5 }, truck, rates).verdict).toBe('thin');
    expect(estimate({ ...l, price: Math.floor(e.cost.total) - 1 }, truck, rates).verdict).toBe('loss');
  });
  it('ignores unknown items and negative amounts', () => {
    const e = estimate(load({ items: { nope: 4, sofa: -2 }, piles: [{ material: 'dirt', yards: -3 }] }), truck, rates);
    expect(e.basis).toBe('empty');
  });
  it('keeps every truck, material and size finite with the margin intact', () => {
    for (const t of TRUCK_PRESETS)
      for (const m of MATERIALS)
        for (const y of [0.1, 1, 5, 20, 60]) {
          const e = estimate(load({ piles: [{ material: m.id, yards: y }] }), t, rates);
          expect(Number.isFinite(e.price)).toBe(true);
          expect(e.margin).toBeGreaterThanOrEqual(rates.minMargin - 1e-9);
          expect(e.price % 5).toBe(0);
        }
  });
  it('has sane catalog data', () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
    for (const i of ITEMS) expect(i.lbs / i.cuft).toBeLessThan(60);
  });
});
