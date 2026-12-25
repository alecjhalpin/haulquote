import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { money, pct, truckShare } from '../core/format';
import type { Estimate, Rates } from '../core/types';
import { tick } from '../lib/haptics';
import { Icon, T, useRepeat, type IconName } from './kit';
import { FONT, SIGN } from './theme';

export function signReason(e: Estimate, rates: Rates, custom: boolean): string {
  const keep = pct(rates.minMargin);
  if (e.basis === 'empty') return 'Your price shows up here as you load.';
  if (e.verdict === 'loss') return `This job costs you ${money(e.cost.total)}. You'd be paying to work.`;
  if (e.verdict === 'thin') return `Under your ${keep} floor. Don't go below ${money(e.floor)}.`;
  if (e.loads > 1 && e.weightFill > e.volumeFill) return `Too heavy for one run. The price covers all ${e.loads} trips.`;
  if (custom) return `You can come down to ${money(e.floor)} and still keep ${keep}.`;
  if (e.basis === 'weight') return `Priced by weight: ${pct(e.weightFill)} of what this truck can carry.`;
  if (e.basis === 'margin') return `Raised so you keep at least ${keep} after costs.`;
  if (e.basis === 'minimum') return 'Your minimum for showing up.';
  return `Priced by space. You can come down to ${money(e.floor)}.`;
}

function Nudge({ icon, label, onStep, ink }: { icon: IconName; label: string; onStep: () => void; ink: string }) {
  const press = useRepeat(() => {
    tick();
    onStep();
  });
  return (
    <Pressable {...press} accessibilityRole="button" accessibilityLabel={label} hitSlop={6}
      style={({ pressed }) => [styles.nudge, { borderColor: ink, opacity: pressed ? 0.55 : 1 }]}>
      <Icon name={icon} size={18} color={ink} />
    </Pressable>
  );
}

/** The price, as a road sign: green pays, yellow is thin, red loses money. */
export function PriceSign({
  est, rates, onPrice, custom,
}: {
  est: Estimate;
  rates: Rates;
  onPrice: (n: number | null) => void;
  custom: boolean;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const empty = est.basis === 'empty';
  const { face, ink } = SIGN[empty ? 'empty' : est.verdict];
  const nudge = (by: number) => onPrice(Math.max(0, Math.round((est.price + by) / 5) * 5));

  return (
    <View>
      <View style={[styles.tab, { backgroundColor: face }]}>
        <View style={[styles.tabInner, { borderColor: ink }]}>
          <T v="smallStrong" color={ink} maxFontSizeMultiplier={1.2} style={{ lineHeight: 18 }}>
            {est.loads > 1 ? `${est.loads} trips` : truckShare(est.fill)}
          </T>
        </View>
      </View>
      <View style={[styles.sign, { backgroundColor: face }]} accessibilityLiveRegion="polite">
        <View style={[styles.inner, { borderColor: ink }]}>
          <View style={styles.main}>
            {empty ? null : <Nudge icon="minus" label="Lower price by 5 dollars" onStep={() => nudge(-5)} ink={ink} />}
            {editing !== null ? (
              <TextInput
                autoFocus
                accessibilityLabel="Type a price"
                keyboardType="number-pad"
                returnKeyType="done"
                value={editing}
                placeholder={money(est.price)}
                placeholderTextColor={`${ink}99`}
                maxFontSizeMultiplier={1}
                onChangeText={(v) => {
                  const clean = v.replace(/\D/g, '').slice(0, 6);
                  setEditing(clean);
                  onPrice(clean ? Number(clean) : null);
                }}
                onBlur={() => setEditing(null)}
                onSubmitEditing={() => setEditing(null)}
                style={[styles.price, styles.priceBox, styles.priceInput, { color: ink, borderColor: ink }]}
              />
            ) : (
              <Pressable
                disabled={empty}
                accessibilityRole="button"
                accessibilityLabel={`Price ${money(est.price)}`}
                accessibilityHint="Lets you type your own price"
                // Starts blank so typing replaces the price. iOS won't select the old one in a box that opens focused.
                onPress={() => setEditing('')}
                style={styles.priceBox}
              >
                <T color={ink} style={styles.price} maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit testID="price">
                  {money(est.price)}
                </T>
              </Pressable>
            )}
            {empty ? null : <Nudge icon="add" label="Raise price by 5 dollars" onStep={() => nudge(5)} ink={ink} />}
            {empty ? null : (
              <View style={styles.keep}>
                <T v="small" color={ink} maxFontSizeMultiplier={1.1}>{est.profit < 0 ? 'You lose' : 'You keep'}</T>
                <T color={ink} maxFontSizeMultiplier={1.1} style={styles.keepValue} testID="profit">
                  {money(Math.abs(est.profit))}
                </T>
              </View>
            )}
          </View>
          <View style={styles.reason}>
            <T v="small" color={ink} maxFontSizeMultiplier={1.25} style={{ flex: 1 }} testID="reason">
              {signReason(est, rates, custom)}
            </T>
            {custom && !empty ? (
              <Pressable accessibilityRole="button" hitSlop={10} onPress={() => onPrice(null)}>
                <T v="smallStrong" color={ink} maxFontSizeMultiplier={1.25} style={{ textDecorationLine: 'underline' }}>
                  Back to {money(est.suggested)}
                </T>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tab: { alignSelf: 'flex-end', marginRight: 18, padding: 3, paddingBottom: 0, borderTopLeftRadius: 9, borderTopRightRadius: 9, marginBottom: -4, zIndex: 1 },
  tabInner: { borderWidth: 1.5, borderBottomWidth: 0, borderTopLeftRadius: 7, borderTopRightRadius: 7, paddingHorizontal: 12, paddingTop: 5, paddingBottom: 3 },
  sign: { borderRadius: 14, padding: 4 },
  inner: { borderWidth: 2, borderRadius: 11, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 9, gap: 6 },
  main: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52 },
  priceBox: { flex: 1, minWidth: 0, justifyContent: 'center' },
  price: { fontFamily: FONT.extra, fontSize: 44, lineHeight: 52, letterSpacing: -1, textAlign: 'center', fontVariant: ['tabular-nums'] },
  priceInput: { borderBottomWidth: 2, height: 52, padding: 0 },
  nudge: { width: 38, height: 38, borderRadius: 19, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  keep: { alignItems: 'flex-end', minWidth: 78, paddingLeft: 6 },
  keepValue: { fontFamily: FONT.extra, fontSize: 23, lineHeight: 27, fontVariant: ['tabular-nums'] },
  reason: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
});
