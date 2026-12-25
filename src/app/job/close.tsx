import { router, useLocalSearchParams } from 'expo-router';
import { Switch } from 'react-native';
import { money } from '../../core/format';
import { jobEstimate, jobResult, jobTotals } from '../../core/jobs';
import { success } from '../../lib/haptics';
import { useForm } from '../../lib/useForm';
import { useStore } from '../../store/store';
import { Button, NumberField, Page, Panel, Row, T } from '../../ui/kit';
import { useTheme } from '../../ui/theme';

export default function CloseScreen() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const job = useStore((s) => s.jobs[id]);
  const closeOut = useStore((s) => s.closeOut);
  const est = job ? jobEstimate(job) : null;
  const { form, latest, edit } = useForm(() => ({
    disposal: job?.actuals?.disposal ?? Math.round(est?.cost.disposal ?? 0),
    hours: job?.actuals?.hours ?? est?.hours ?? 0,
    collected: job?.actuals?.collected ?? (job ? jobTotals(job).total : 0),
    paid: job?.status === 'paid',
  }));
  if (!job || !est) return null;
  const { paid, ...actuals } = form;
  const { profit } = jobResult({ ...job, actuals });
  return (
    <Page>
      <T color={t.muted}>Type what really happened. Haulworth compares it with the quote and gets your next price closer.</T>
      <NumberField label="Dump ticket" prefix="$" decimals={2} value={form.disposal} onChange={(disposal) => edit({ disposal })}
        hint={`You guessed ${money(est.cost.disposal)}.`} />
      <NumberField label="Hours, door to door" suffix="hr" decimals={2} value={form.hours} onChange={(hours) => edit({ hours })}
        hint={`You guessed ${est.hours}, with ${est.crew} ${est.crew === 1 ? 'person' : 'people'}.`} />
      <NumberField label="What you charged" prefix="$" decimals={2} value={form.collected} onChange={(collected) => edit({ collected })}
        hint={job.rates.taxPct > 0 ? 'Include the sales tax.' : 'Change it if the price moved on site.'} />
      <Panel>
        <Row first label="They've paid me" right={<Switch accessibilityLabel="They've paid me" value={paid} onValueChange={(on) => edit({ paid: on })} trackColor={{ true: '#0A7A56', false: t.line }} />} />
      </Panel>
      <T v="strong" color={profit >= 0 ? t.tint : t.danger} style={{ textAlign: 'center' }}>
        {profit >= 0 ? `You keep ${money(profit)}` : `You lost ${money(-profit)}`}
      </T>
      <Button label="Save the numbers" onPress={() => {
        const { paid: gotPaid, ...typed } = latest.current;
        closeOut(job.id, typed, gotPaid);
        success();
        router.back();
      }} />
    </Page>
  );
}
