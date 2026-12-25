import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { ITEMS } from '../core/catalog';
import { money } from '../core/format';
import type { CatalogItem } from '../core/types';
import { useStore } from '../store/store';
import { Button, Empty, Field, IconButton, Page, Panel, Row, Section, Stepper } from '../ui/kit';

const GROUPS: CatalogItem['group'][] = ['Furniture', 'Appliances', 'Bags & boxes', 'Outdoor', 'Fixtures', 'Specialty'];

export default function ItemsScreen() {
  const items = useStore((s) => s.draft.load.items);
  const setLoad = useStore((s) => s.setLoad);
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const groups = useMemo(
    () =>
      GROUPS.map((g) => ({
        name: g,
        items: ITEMS.filter((i) => i.group === g && (!q || i.name.toLowerCase().includes(q))),
      })).filter((g) => g.items.length),
    [q],
  );
  const count = Object.values(items).reduce((a, b) => a + b, 0);
  const put = (id: string, n: number) => {
    const { [id]: _old, ...rest } = items;
    setLoad({ items: n > 0 ? { ...rest, [id]: n } : rest, price: null });
  };
  return (
    <View style={{ flex: 1 }}>
      <Page bottom={24}>
        <Field label="Find an item" placeholder="Sofa, tire, hot tub" value={query} onChangeText={setQuery}
          autoCorrect={false} clearButtonMode="while-editing" returnKeyType="search" />
        {groups.map((g) => (
          <Section key={g.name} title={g.name}>
            <Panel>
              {g.items.map((it, i) => {
                const n = items[it.id] ?? 0;
                return (
                  <Row key={it.id} first={i === 0} label={it.name}
                    detail={it.surcharge ? `+${money(it.surcharge)}` : undefined}
                    right={
                      n > 0 ? (
                        <Stepper name={it.name} value={n} max={200} onChange={(v) => put(it.id, v)} />
                      ) : (
                        <IconButton name="add" size={36} label={`Add ${it.name}`} onPress={() => put(it.id, 1)} />
                      )
                    } />
                );
              })}
            </Panel>
          </Section>
        ))}
        {groups.length ? null : (
          <Empty title="Not on the list" body="Close this and drag the truck instead. A loose pile covers anything we don't name." />
        )}
      </Page>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 28 }}>
        <Button label={count ? `Done, ${count} ${count === 1 ? 'item' : 'items'}` : 'Done'} onPress={() => router.back()} />
      </View>
    </View>
  );
}
