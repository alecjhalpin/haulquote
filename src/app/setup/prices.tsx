import { useState } from 'react';
import { buildTiers } from '../../core/catalog';
import { useStore } from '../../store/store';
import { Button, NumberField, Page, Panel, Section, T } from '../../ui/kit';
import { PriceLadder } from '../../ui/PriceLadder';
import { useTheme } from '../../ui/theme';
import { View } from 'react-native';

const NAMES = ['⅛ truck', '¼ truck', '⅜ truck', '½ truck', '⅝ truck', '¾ truck', '⅞ truck'];

export default function PricesScreen() {
  const t = useTheme();
  const rates = useStore((s) => s.settings.rates);
  const set = useStore((s) => s.setRates);
  const [fine, setFine] = useState(false);
  const full = rates.tiers[7] ?? rates.minimum;
  return (
    <Page>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <NumberField style={{ flex: 1 }} label="Smallest job" prefix="$" value={rates.minimum}
          onChange={(minimum) => set({ minimum, tiers: buildTiers(minimum, full) })} />
        <NumberField style={{ flex: 1 }} label="Full truck" prefix="$" value={full}
          onChange={(n) => set({ tiers: buildTiers(rates.minimum, n) })} />
      </View>
      <Section title="What that makes each load" note="Changing either number above redraws all of these.">
        <Panel style={{ paddingVertical: 14, paddingHorizontal: 10 }}><PriceLadder tiers={rates.tiers} /></Panel>
        <Button kind="plain" label={fine ? 'Hide the steps' : 'Set each step myself'} onPress={() => setFine(!fine)} />
      </Section>
      {fine ? NAMES.map((name, i) => (
        <NumberField key={name} label={name} prefix="$" value={rates.tiers[i] ?? 0}
          onChange={(n) => set({ tiers: rates.tiers.map((x, j) => (j === i ? n : x)) })} />
      )) : null}
      <NumberField label="Always keep at least" suffix="%" value={Math.round(rates.minMargin * 100)}
        onChange={(n) => set({ minMargin: Math.min(90, n) / 100 })}
        hint="After labor, dump and fuel. If a load is heavy or far away, Haulworth raises the price until you do." />
      <NumberField label="Sales tax" suffix="%" decimals={3} value={rates.taxPct} onChange={(n) => set({ taxPct: Math.min(30, n) })}
        hint="Added on top of the price. Some states tax junk removal and some don't, so check yours." />
      <T v="small" color={t.muted}>Saved quotes keep the price they were made with.</T>
    </Page>
  );
}
