import { router, useLocalSearchParams } from 'expo-router';
import { TRUCK_PRESETS } from '../../core/catalog';
import { confirm } from '../../lib/dialog';
import { newId } from '../../lib/id';
import { useForm } from '../../lib/useForm';
import { useStore } from '../../store/store';
import { Button, Field, Page, Section } from '../../ui/kit';
import { TruckFields, TruckPresets } from '../../ui/TruckForm';

export default function TruckScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { trucks, activeTruckId } = useStore((s) => s.settings);
  const { saveTruck, removeTruck, selectTruck } = useStore.getState();
  const existing = trucks.find((x) => x.id === id);
  const { form: truck, latest, edit } = useForm(() => existing ?? { ...TRUCK_PRESETS[1]!, id: newId() });
  const ok = truck.length > 0 && truck.width > 0 && truck.height > 0 && truck.payloadLbs > 0;
  return (
    <Page>
      <Field label="Name" value={truck.name} onChangeText={(name) => edit({ name })} />
      <TruckFields value={truck} onChange={edit} />
      <Section title="Or start from a common one">
        <TruckPresets value={truck} onPick={edit} />
      </Section>
      <Button label="Save truck" disabled={!ok} onPress={() => {
        saveTruck({ ...latest.current, name: latest.current.name.trim() || 'My truck' });
        router.back();
      }} />
      {existing && existing.id !== activeTruckId ? (
        <Button kind="secondary" label="Quote with this truck" onPress={() => { selectTruck(existing.id); router.back(); }} />
      ) : null}
      {existing && trucks.length > 1 ? (
        <Button kind="danger" label="Remove this truck" onPress={async () => {
          if (await confirm(`Remove ${existing.name}?`, 'Jobs already quoted with it keep their numbers.', 'Remove', true)) {
            removeTruck(existing.id);
            router.back();
          }
        }} />
      ) : null}
    </Page>
  );
}
