import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { buildTiers } from '../core/catalog';
import { money } from '../core/format';
import { success } from '../lib/haptics';
import { activeTruck, useStore } from '../store/store';
import { Button, NumberField, Page, Panel, Segments, T } from '../ui/kit';
import { PriceLadder } from '../ui/PriceLadder';
import { TruckFields, TruckPresets } from '../ui/TruckForm';
import { useTheme } from '../ui/theme';

/** Three questions, each already answered with a usable guess. */
export default function Welcome() {
  const t = useTheme();
  const [step, setStep] = useState(0);
  const settings = useStore((s) => s.settings);
  const { saveTruck, setRates, finishOnboarding } = useStore.getState();
  const { rates } = settings;
  const truck = activeTruck(settings);
  const full = rates.tiers[7] ?? 0;
  const { disposal } = rates;

  const steps = [
    {
      title: 'What do you haul with?',
      body: 'Haulworth prices by how full it gets, and by how much it can legally carry.',
      form: (
        <>
          <TruckPresets value={truck} onPick={saveTruck} />
          <TruckFields value={truck} onChange={(patch) => saveTruck({ ...activeTruck(useStore.getState().settings), ...patch })} />
        </>
      ),
    },
    {
      title: 'What do you charge?',
      body: 'Two numbers are enough. We fill in the rest.',
      form: (
        <>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <NumberField style={{ flex: 1 }} label="Smallest job" prefix="$" value={rates.minimum} onChange={(minimum) => setRates({ minimum, tiers: buildTiers(minimum, full) })} />
            <NumberField style={{ flex: 1 }} label="Full truck" prefix="$" value={full} onChange={(n) => setRates({ tiers: buildTiers(rates.minimum, n) })} />
          </View>
          <Panel style={{ paddingVertical: 14, paddingHorizontal: 10 }}><PriceLadder tiers={rates.tiers} /></Panel>
        </>
      ),
    },
    {
      title: 'What does a job cost you?',
      body: `This is how Haulworth knows when ${money(full)} for a full truck isn't enough. Customers never see it.`,
      form: (
        <>
          <Segments value={disposal.mode} onChange={(mode) => setRates({ disposal: { ...disposal, mode } })}
            options={[{ value: 'ton', label: 'By the ton' }, { value: 'yard', label: 'By the yard' }, { value: 'load', label: 'Flat per load' }]} />
          <NumberField label={`Your dump charges, per ${disposal.mode}`} prefix="$" decimals={2} value={disposal.rate} onChange={(rate) => setRates({ disposal: { ...disposal, rate } })}
            hint="It's on your last dump ticket." />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <NumberField style={{ flex: 1 }} label="Crew" suffix="people" value={rates.crew} onChange={(n) => setRates({ crew: Math.min(20, Math.max(1, n)) })} />
            <NumberField style={{ flex: 1 }} label="Pay each" prefix="$" suffix="/hr" decimals={2} value={rates.wage} onChange={(wage) => setRates({ wage })} hint="Count yourself too." />
          </View>
        </>
      ),
    },
  ];
  const now = steps[step]!;
  const last = step === steps.length - 1;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <Page key={step} gap={18}>
        <T v="small" color={t.muted}>Question {step + 1} of 3</T>
        <View style={{ gap: 6, marginTop: -10 }}>
          <T v="title">{now.title}</T>
          <T color={t.muted}>{now.body}</T>
        </View>
        {now.form}
      </Page>
      <View style={{ paddingHorizontal: 16, paddingVertical: 10, gap: 2 }}>
        <Button label={last ? 'Start quoting' : 'Next'} onPress={() => {
          if (!last) return setStep(step + 1);
          success();
          finishOnboarding();
        }} />
        {step > 0 ? <Button kind="plain" label="Back" onPress={() => setStep(step - 1)} /> : null}
      </View>
    </SafeAreaView>
  );
}
