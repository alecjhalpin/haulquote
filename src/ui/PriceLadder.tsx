import { View } from 'react-native';
import { money } from '../core/format';
import { T } from './kit';
import { useTheme } from './theme';

const NAMES = ['⅛', '¼', '⅜', '½', '⅝', '¾', '⅞', 'Full'];

/** The price at every eighth of a truck, drawn as a filling bed. */
export function PriceLadder({ tiers }: { tiers: number[] }) {
  const t = useTheme();
  const top = Math.max(...tiers, 1);
  return (
    <View style={{ flexDirection: 'row', gap: 3, alignItems: 'flex-end' }} accessible
      accessibilityLabel={tiers.map((p, i) => `${NAMES[i]} truck ${money(p)}`).join(', ')}>
      {tiers.map((p, i) => (
        <View key={i} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
          <T v="small" maxFontSizeMultiplier={1} numberOfLines={1} style={{ fontSize: 12, fontVariant: ['tabular-nums'] }}>{money(p)}</T>
          <View style={{ width: '100%', height: Math.max(6, (p / top) * 72), backgroundColor: t.tint, borderTopLeftRadius: 4, borderTopRightRadius: 4 }} />
          <T v="smallStrong" color={t.muted} maxFontSizeMultiplier={1}>{NAMES[i]}</T>
        </View>
      ))}
    </View>
  );
}
