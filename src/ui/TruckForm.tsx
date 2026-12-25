import { View } from 'react-native';
import { TRUCK_PRESETS } from '../core/catalog';
import { yards } from '../core/format';
import { capacityYards } from '../core/pricing';
import type { Truck } from '../core/types';
import { Icon, NumberField, Panel, Row, T } from './kit';
import { useTheme } from './theme';

export function TruckPresets({ value, onPick }: { value: Truck; onPick: (t: Truck) => void }) {
  const t = useTheme();
  return (
    <Panel>
      {TRUCK_PRESETS.map((p, i) => (
        <Row key={p.id} first={i === 0} label={p.name}
          detail={`${yards(capacityYards(p))}, carries ${p.payloadLbs.toLocaleString('en-US')} lb`}
          onPress={() => onPick({ ...p, id: value.id })}
          right={value.name === p.name ? <Icon name="check" size={18} color={t.tint} /> : <View />} />
      ))}
    </Panel>
  );
}

export function TruckFields({ value, onChange }: { value: Truck; onChange: (t: Truck) => void }) {
  const t = useTheme();
  const put = (patch: Partial<Truck>) => onChange({ ...value, ...patch });
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <NumberField style={{ flex: 1 }} label="Length" suffix="ft" decimals={2} value={value.length} onChange={(length) => put({ length })} />
        <NumberField style={{ flex: 1 }} label="Width" suffix="ft" decimals={2} value={value.width} onChange={(width) => put({ width })} />
        <NumberField style={{ flex: 1 }} label="Height" suffix="ft" decimals={2} value={value.height} onChange={(height) => put({ height })} />
      </View>
      <T v="small" color={t.muted}>Inside the bed, up to where you'd stop stacking. That's {yards(capacityYards(value))}.</T>
      <NumberField label="Most it can carry" suffix="lb" value={value.payloadLbs} onChange={(payloadLbs) => put({ payloadLbs })}
        hint="Check the sticker: the GVWR minus what the truck or trailer weighs empty." />
    </View>
  );
}
