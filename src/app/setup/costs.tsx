import { Switch, View } from 'react-native';
import { useStore } from '../../store/store';
import { NumberField, Page, Panel, Row, Section, Segments } from '../../ui/kit';
import { useTheme } from '../../ui/theme';

export default function CostsScreen() {
  const t = useTheme();
  const rates = useStore((s) => s.settings.rates);
  const set = useStore((s) => s.setRates);
  const { disposal } = rates;
  const row = { flexDirection: 'row', gap: 12 } as const;
  return (
    <Page>
      <Section title="The dump" note="It's on your last ticket. If you've lost it, your landfill or transfer station posts its rates.">
        <Segments value={disposal.mode} onChange={(mode) => set({ disposal: { ...disposal, mode } })}
          options={[{ value: 'ton', label: 'By the ton' }, { value: 'yard', label: 'By the yard' }, { value: 'load', label: 'Flat per load' }]} />
        <View style={row}>
          <NumberField style={{ flex: 1 }} label={`Per ${disposal.mode}`} prefix="$" decimals={2} value={disposal.rate} onChange={(rate) => set({ disposal: { ...disposal, rate } })} />
          <NumberField style={{ flex: 1 }} label="Minimum at the gate" prefix="$" decimals={2} value={disposal.minimum} onChange={(minimum) => set({ disposal: { ...disposal, minimum } })} />
        </View>
        <Panel>
          <Row first label="Small jobs share a dump run" detail="Turn off if you dump after every job."
            right={<Switch accessibilityLabel="Small jobs share a dump run" value={rates.shareDump} onValueChange={(shareDump) => set({ shareDump })} trackColor={{ true: '#0A7A56', false: t.line }} />} />
        </Panel>
      </Section>
      <Section title="Your crew">
        <View style={row}>
          <NumberField style={{ flex: 1 }} label="Usual crew" suffix="people" value={rates.crew} onChange={(n) => set({ crew: Math.min(20, Math.max(1, n)) })} />
          <NumberField style={{ flex: 1 }} label="Pay per person" prefix="$" suffix="/hr" decimals={2} value={rates.wage} onChange={(wage) => set({ wage })}
            hint="Count yourself too." />
        </View>
      </Section>
      <Section title="The truck" note="Per mile should cover fuel, tires and repairs. The IRS business rate is a fair starting point; a loaded trailer costs more.">
        <View style={row}>
          <NumberField style={{ flex: 1 }} label="Per mile" prefix="$" decimals={2} value={rates.perMile} onChange={(perMile) => set({ perMile })} />
          <NumberField style={{ flex: 1 }} label="Usual round trip" suffix="mi" value={rates.miles} onChange={(miles) => set({ miles })} />
        </View>
        <NumberField label="Of that, the dump run" suffix="mi" value={rates.dumpRunMiles} onChange={(dumpRunMiles) => set({ dumpRunMiles })}
          hint="Added again for every extra trip a big load needs." />
      </Section>
    </Page>
  );
}
