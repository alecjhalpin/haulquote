import { View } from 'react-native';
import { newId } from '../../lib/id';
import { useStore } from '../../store/store';
import { Button, Field, IconButton, NumberField, Page, T } from '../../ui/kit';
import { useTheme } from '../../ui/theme';

export default function ExtrasScreen() {
  const t = useTheme();
  const adders = useStore((s) => s.settings.rates.adders);
  const set = useStore((s) => s.setRates);
  const edit = (id: string, patch: { name?: string; price?: number }) =>
    set({ adders: adders.map((a) => (a.id === id ? { ...a, ...patch } : a)) });
  return (
    <Page gap={16}>
      <T color={t.muted}>These show up under On site while you quote. Customers see the name, never the amount.</T>
      {adders.map((a) => (
        <View key={a.id} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}>
          <Field style={{ flex: 1.7 }} label="Name" value={a.name} onChangeText={(name) => edit(a.id, { name })} />
          <NumberField style={{ flex: 1 }} label="Adds" prefix="$" value={a.price} onChange={(price) => edit(a.id, { price })} />
          <View style={{ height: 48, justifyContent: 'center' }}>
            <IconButton name="trash" size={40} face="transparent" color={t.danger} label={`Remove ${a.name}`} onPress={() => set({ adders: adders.filter((x) => x.id !== a.id) })} />
          </View>
        </View>
      ))}
      <Button kind="secondary" icon="add" label="Add a charge" onPress={() => set({ adders: [...adders, { id: newId(), name: '', price: 25 }] })} />
    </Page>
  );
}
