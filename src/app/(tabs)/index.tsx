import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MATERIALS, itemById, materialById } from '../../core/catalog';
import { lbs, lbsOf, money, yardsOf } from '../../core/format';
import { capacityYards, estimate } from '../../core/pricing';
import type { MaterialId } from '../../core/types';
import { choose } from '../../lib/dialog';
import { success } from '../../lib/haptics';
import { activeTruck, canSave, useStore } from '../../store/store';
import { CostBreakdown } from '../../ui/CostBreakdown';
import { Button, Icon, Panel, Row, Section, Stepper, T } from '../../ui/kit';
import { MATERIAL_COLOR } from '../../ui/materials';
import { PriceSign } from '../../ui/PriceSign';
import { TruckBed } from '../../ui/TruckBed';
import { useTheme } from '../../ui/theme';

const round1 = (n: number) => Math.round(n * 10) / 10;

export default function QuoteScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const settings = useStore((s) => s.settings);
  const { load, editing } = useStore((s) => s.draft);
  const job = useStore((s) => (editing ? s.jobs[editing] : undefined));
  const { setLoad, clearDraft, applyEdit, selectTruck } = useStore.getState();
  const truck = job?.truck ?? activeTruck(settings);
  const rates = job?.rates ?? settings.rates;
  const est = useMemo(() => estimate(load, truck, rates), [load, truck, rates]);
  const [picked, setPicked] = useState<MaterialId | null>(null);
  const active = picked ?? load.piles.at(-1)?.material ?? 'household';
  const empty = est.basis === 'empty';

  /** Changing the load drops a typed price: it was for a different load. */
  const setPile = (material: MaterialId, amount: number) => {
    const known = load.piles.some((p) => p.material === material);
    const next = known
      ? load.piles.map((p) => (p.material === material ? { ...p, yards: amount } : p))
      : [...load.piles, { material, yards: amount }];
    setLoad({ piles: next.filter((p) => p.yards > 0.01), price: null });
  };
  const setItem = (id: string, n: number) => {
    const { [id]: _old, ...rest } = load.items;
    setLoad({ items: n > 0 ? { ...rest, [id]: n } : rest, price: null });
  };
  const fillTo = (share: number) => {
    const current = load.piles.find((p) => p.material === active)?.yards ?? 0;
    const others = est.yards - current;
    setPile(active, Math.max(0, share * capacityYards(truck) - others));
  };

  const reset = () => {
    setPicked(null);
    clearDraft();
  };
  const save = () => {
    setPicked(null);
    if (editing) {
      success();
      const id = applyEdit();
      if (id) router.push({ pathname: '/job/[id]', params: { id } });
    } else {
      router.push(canSave(settings) ? '/save' : '/paywall');
    }
  };
  const pickTruck = async () => {
    if (settings.trucks.length < 2 || editing) return;
    const id = await choose('Which truck?', settings.trucks.map((x) => ({ value: x.id, label: x.name })));
    if (id) selectTruck(id);
  };

  const items = Object.entries(load.items);
  const extras = rates.adders;
  const bedHeight = Math.max(142, Math.min(214, height * 0.225));

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <View style={styles.top}>
        <View style={styles.header}>
          <Pressable onPress={pickTruck} disabled={settings.trucks.length < 2 || !!editing} style={styles.truckName}
            accessibilityRole={settings.trucks.length > 1 ? 'button' : 'header'}>
            <T v="head" numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ flexShrink: 1 }}>
              {job ? `Editing ${job.customer.name || 'quote'}` : truck.name}
            </T>
            {settings.trucks.length > 1 && !editing ? <Icon name="down" size={13} /> : null}
          </Pressable>
          {!empty || editing ? (
            <Button kind="plain" label={editing ? 'Cancel' : 'Clear'} onPress={reset} style={styles.headerButton} />
          ) : null}
          <Button label={editing ? 'Update' : 'Save quote'} disabled={empty} onPress={save} style={[styles.headerButton, { minHeight: 42 }]} />
        </View>
        <TruckBed load={load} truck={truck} est={est} active={active} onFill={fillTo} height={bedHeight} />
        <View style={styles.meters}>
          <T v="small" color={t.muted} maxFontSizeMultiplier={1.1} numberOfLines={1}>
            {yardsOf(est.yards, capacityYards(truck))}
          </T>
          <T
            v={est.weightFill > est.volumeFill ? 'smallStrong' : 'small'}
            color={est.weightFill > est.volumeFill && !empty ? t.limit : t.muted}
            maxFontSizeMultiplier={1.1}
            numberOfLines={1}
          >
            {lbsOf(est.lbs, truck.payloadLbs)}
          </T>
        </View>
        <PriceSign est={est} rates={rates} custom={load.price !== null} onPrice={(price) => setLoad({ price })} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.body}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Section title="What's going in" {...(est.weightFill > 0.75 ? { note: 'Weights are estimates. When it gets close to the line, trust a scale over an app.' } : {})}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll} contentContainerStyle={styles.chips}>
            {MATERIALS.map((m) => {
              const on = m.id === active;
              return (
                <Pressable
                  key={m.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => setPicked(m.id)}
                  style={[styles.chip, { backgroundColor: on ? t.ink : t.surface }]}
                >
                  <View style={[styles.dot, { backgroundColor: MATERIAL_COLOR[m.id] }]} />
                  <T v="smallStrong" color={on ? t.bg : t.ink} maxFontSizeMultiplier={1.3}>{m.name}</T>
                </Pressable>
              );
            })}
          </ScrollView>
          <Panel>
            {load.piles.map((p, i) => (
              <Row
                key={p.material}
                first={i === 0}
                swatch={MATERIAL_COLOR[p.material]}
                label={materialById(p.material).name}
                detail={lbs(p.yards * materialById(p.material).lbsPerYard)}
                right={
                  <Stepper name={`${materialById(p.material).name} yards`} value={round1(p.yards)} step={0.5} max={400}
                    format={(n) => `${n} yd³`} onChange={(n) => setPile(p.material, n)} />
                }
              />
            ))}
            {items.map(([id, n], i) => {
              const it = itemById(id);
              if (!it) return null;
              return (
                <Row
                  key={id}
                  first={i === 0 && !load.piles.length}
                  swatch={MATERIAL_COLOR.items}
                  label={it.name}
                  detail={it.surcharge ? `+${money(it.surcharge)} each` : undefined}
                  right={<Stepper name={it.name} value={n} max={200} onChange={(q) => setItem(id, q)} />}
                />
              );
            })}
            <Pressable accessibilityRole="button" onPress={() => router.push('/items')}
              style={[styles.addRow, empty ? null : { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.line }]}>
              <Icon name="add" size={17} color={t.tint} />
              <T v="strong" color={t.tint}>Add a couch, fridge, mattress…</T>
            </Pressable>
          </Panel>
        </Section>

        {empty ? null : (
          <>
            <Section title="On site">
              <Panel>
                <Row first label="Crew" right={<Stepper name="crew" value={est.crew} min={1} max={12} dim={load.crew === null}
                  onChange={(crew) => setLoad({ crew })} />} />
                <Row label="Hours, door to door" detail={load.hours === null ? 'Estimated from the load' : undefined}
                  right={<Stepper name="hours" value={est.hours} step={0.25} min={0.25} max={40} dim={load.hours === null}
                    onChange={(hours) => setLoad({ hours })} />} />
                <Row label="Miles, round trip" detail={load.miles === null ? 'Your usual' : undefined}
                  right={<Stepper name="miles" value={Math.round(load.miles ?? est.miles)} step={5} max={500} dim={load.miles === null}
                    onChange={(miles) => setLoad({ miles })} />} />
                {extras.map((a) => (
                  <Row key={a.id} label={a.name} detail={`+${money(a.price)}`}
                    right={<Stepper name={a.name} value={load.adders[a.id] ?? 0} max={20} dim={!load.adders[a.id]}
                      onChange={(n) => setLoad({ adders: { ...load.adders, [a.id]: n }, price: null })} />} />
                ))}
              </Panel>
            </Section>
            <Section title="Where the money goes" note="Job costs only. Insurance, ads and truck payments come out of what you keep.">
              <CostBreakdown price={est.price} labor={est.cost.labor} disposal={est.cost.disposal} truck={est.cost.truck}
                laborNote={`${est.crew} people × ${est.hours} hr`} />
            </Section>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: 16, paddingBottom: 12, gap: 6, maxWidth: 640, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 50, gap: 4 },
  truckName: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 },
  headerButton: { paddingHorizontal: 14, paddingVertical: 6 },
  meters: { flexDirection: 'row', marginBottom: -20, paddingRight: 118, gap: 14 },
  body: { padding: 16, paddingTop: 8, gap: 24, paddingBottom: 32, maxWidth: 640, width: '100%', alignSelf: 'center' },
  chipScroll: { marginHorizontal: -16 },
  chips: { gap: 8, paddingHorizontal: 16 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 40, paddingHorizontal: 13, borderRadius: 20 },
  dot: { width: 12, height: 12, borderRadius: 4 },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 52 },
});
