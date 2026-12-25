import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { exactMoney, money, monthName, pct } from '../../core/format';
import { jobsCsv, monthlyProfit, periodRange, report, type Period } from '../../core/jobs';
import { errorText, notify } from '../../lib/dialog';
import { success, tick } from '../../lib/haptics';
import { shareFile } from '../../lib/share';
import { useStore } from '../../store/store';
import { Button, Empty, Panel, Row, Section, Segments, T } from '../../ui/kit';
import { useTheme } from '../../ui/theme';

export default function MoneyScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const jobs = useStore((s) => s.jobs);
  const { rates, pro } = useStore((s) => s.settings);
  const setRates = useStore((s) => s.setRates);
  const [period, setPeriod] = useState<Period>('month');
  const all = useMemo(() => Object.values(jobs), [jobs]);
  const r = useMemo(() => report(all, ...periodRange(period, Date.now())), [all, period]);
  const months = useMemo(() => monthlyProfit(all, Date.now()), [all]);
  const drift = r.dumpDrift;
  const newRate = drift ? Math.round(rates.disposal.rate * drift) : rates.disposal.rate;

  const pick = (p: Period) => (pro || p === 'month' ? setPeriod(p) : router.push('/paywall'));
  const exportCsv = async () => {
    if (!pro) return router.push('/paywall');
    try {
      await shareFile('haulworth-jobs.csv', jobsCsv(all), 'text/csv', 'public.comma-separated-values-text');
    } catch (e) {
      notify("Couldn't export", errorText(e));
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: t.bg }}
      contentInsetAdjustmentBehavior="never"
      contentInset={{ bottom: insets.bottom }}
      contentContainerStyle={{ padding: 16, paddingTop: insets.top + 12, paddingBottom: 32, gap: 24, maxWidth: 640, width: '100%', alignSelf: 'center' }}
    >
      <View style={{ gap: 14 }}>
        <T v="title">Money</T>
        <Segments value={period} onChange={pick} options={[
          { value: 'month', label: 'This month' }, { value: 'last', label: 'Last month' }, { value: 'year', label: 'This year' },
        ]} />
      </View>

      {all.some((j) => j.closedAt !== null) ? (
        <>
          <View>
            <T color={t.muted}>You kept</T>
            <T color={r.profit < 0 ? t.danger : t.ink} style={styles.hero} maxFontSizeMultiplier={1.2} testID="kept">{money(r.profit)}</T>
            <T color={t.muted}>
              {r.jobs ? `${pct(r.margin)} of ${money(r.revenue)}, over ${r.jobs} ${r.jobs === 1 ? 'job' : 'jobs'}` : 'No jobs finished in this stretch.'}
            </T>
          </View>
          <Months data={months} />
        </>
      ) : (
        <Empty title="Finish a job to see your money" body="After a job, tap Finish and type in the dump ticket. Haulworth works out what you really kept."
          action={<Button label="See open jobs" onPress={() => router.navigate('/jobs')} />} />
      )}

      {drift !== null && Math.abs(drift - 1) >= 0.08 ? (
        <View style={[styles.drift, { backgroundColor: drift > 1 ? t.limitSoft : t.tintSoft }]}>
          <T v="head">Your dump runs cost {pct(Math.abs(drift - 1))} {drift > 1 ? 'more' : 'less'} than you quote</T>
          <T>
            Based on your real tickets, {money(newRate)} a {rates.disposal.mode} is closer than {money(rates.disposal.rate)}.
          </T>
          <Button label={`Quote with ${money(newRate)} from now on`} onPress={() => {
            setRates({ disposal: { ...rates.disposal, rate: newRate, minimum: Math.round(rates.disposal.minimum * drift) } });
            success();
            notify('Updated', 'New quotes use the new dump rate. Saved quotes keep their price.');
          }} />
        </View>
      ) : null}

      <Panel>
        <Row first label="Owed to you" value={exactMoney(r.owed)} onPress={() => router.navigate('/jobs')} />
        <Row label="Average job" value={r.jobs ? money(r.averageTicket) : 'None yet'} />
        <Row label="Quotes won" detail={r.winRate !== null && r.winRate > 0.85 && r.won + r.lost >= 8 ? 'Winning nearly all of them usually means your prices are low.' : undefined}
          value={r.winRate === null ? 'None yet' : `${r.won} of ${r.won + r.lost}, ${pct(r.winRate)}`} />
        <Row label="Job costs" value={money(r.cost)} />
      </Panel>
      {all.length ? <Button icon="send" kind="secondary" label="Export for your bookkeeper" onPress={() => void exportCsv()} /> : null}
    </ScrollView>
  );
}

const CHART = 128;

/** Six months of profit. Tap a bar to read it; the newest is labeled already. */
function Months({ data }: { data: { start: number; profit: number }[] }) {
  const t = useTheme();
  const [pick, setPick] = useState(data.length - 1);
  const high = Math.max(0, ...data.map((d) => d.profit));
  const low = Math.min(0, ...data.map((d) => d.profit));
  const span = high - low || 1;
  const chosen = data[pick] ?? data[data.length - 1]!;
  return (
    <Section title="Last six months">
      <Panel style={{ paddingTop: 14, paddingBottom: 12 }}>
        <T v="small" color={t.muted} accessibilityLiveRegion="polite">
          {monthName(chosen.start)}: <T v="smallStrong">{money(chosen.profit)}</T>
        </T>
        <View style={styles.bars}>
          {data.map((d, i) => {
            const size = (Math.abs(d.profit) / span) * CHART;
            const above = (high / span) * CHART;
            const on = i === pick;
            return (
              <Pressable key={d.start} accessibilityRole="button" accessibilityLabel={`${monthName(d.start)}, ${money(d.profit)}`}
                accessibilityState={{ selected: on }} onPress={() => { tick(); setPick(i); }} style={styles.slot}>
                <View style={{ height: CHART, width: '100%', alignItems: 'center' }}>
                  <View style={{
                    position: 'absolute', width: 24, height: Math.max(d.profit ? 3 : 0, size),
                    top: d.profit >= 0 ? above - size : above,
                    backgroundColor: d.profit < 0 ? t.danger : t.dark ? '#2FA67A' : '#007A55', opacity: on ? 1 : 0.5,
                    borderTopLeftRadius: d.profit >= 0 ? 4 : 0, borderTopRightRadius: d.profit >= 0 ? 4 : 0,
                    borderBottomLeftRadius: d.profit < 0 ? 4 : 0, borderBottomRightRadius: d.profit < 0 ? 4 : 0,
                  }} />
                  <View style={{ position: 'absolute', top: above, left: 0, right: 0, height: 1, backgroundColor: t.line }} />
                </View>
                <T v={on ? 'smallStrong' : 'small'} color={on ? t.ink : t.muted} maxFontSizeMultiplier={1.2}>{monthName(d.start).slice(0, 3)}</T>
              </Pressable>
            );
          })}
        </View>
      </Panel>
    </Section>
  );
}

const styles = StyleSheet.create({
  hero: { fontFamily: 'Overpass_800ExtraBold', fontSize: 52, lineHeight: 60, letterSpacing: -1.2 },
  drift: { borderRadius: 14, padding: 16, gap: 10 },
  bars: { flexDirection: 'row', marginTop: 12 },
  slot: { flex: 1, alignItems: 'center', gap: 6 },
});
