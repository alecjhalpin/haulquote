import { StyleSheet, View } from 'react-native';
import { money, pct } from '../core/format';
import { Panel, Row, T } from './kit';
import { useTheme } from './theme';

export function CostBreakdown({
  price, labor, disposal, truck, laborNote, keepLabel = 'You keep',
}: {
  price: number;
  labor: number;
  disposal: number;
  truck: number;
  laborNote?: string;
  keepLabel?: string;
}) {
  const t = useTheme();
  const keep = price - labor - disposal - truck;
  const kept = t.dark ? '#2FA67A' : '#007A55';
  // These four pass a color-blind separation check in both modes; keep them together.
  const parts = [
    { label: 'Labor', detail: laborNote, value: labor, color: t.dark ? '#4A92D0' : '#2F78B7' },
    { label: 'Dump', value: disposal, color: t.dark ? '#D07A35' : '#C2661A' },
    { label: 'Truck and fuel', value: truck, color: t.dark ? '#A07FD0' : '#7A5BA6' },
  ];
  const whole = Math.max(price, labor + disposal + truck, 1);
  return (
    <Panel style={{ paddingTop: 16 }}>
      <View style={styles.bar} accessible accessibilityLabel={`${keepLabel} ${money(keep)} of ${money(price)}`}>
        {parts.map((p) => (p.value > 0 ? <View key={p.label} style={{ flex: p.value / whole, backgroundColor: p.color }} /> : null))}
        {keep > 0 ? <View style={{ flex: keep / whole, backgroundColor: kept }} /> : null}
      </View>
      {parts.map((p, i) => (
        <Row key={p.label} first={i === 0} swatch={p.color} label={p.label} detail={p.detail} value={money(p.value)} />
      ))}
      <View style={[styles.keep, { borderTopColor: t.line }]}>
        <View style={[styles.swatch, { backgroundColor: keep >= 0 ? kept : t.danger }]} />
        <T v="strong" style={{ flex: 1 }}>{keep >= 0 ? keepLabel : 'You lose'}</T>
        <T v="strong" color={keep >= 0 ? t.tint : t.danger} style={{ fontVariant: ['tabular-nums'] }}>
          {money(Math.abs(keep))}{price > 0 && keep >= 0 ? `  (${pct(keep / price)})` : ''}
        </T>
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', height: 14, borderRadius: 5, overflow: 'hidden', gap: 2 },
  keep: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54, borderTopWidth: StyleSheet.hairlineWidth },
  swatch: { width: 14, height: 14, borderRadius: 4 },
});
