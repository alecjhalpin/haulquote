import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { formatPhone, money } from '../core/format';
import { estimate } from '../core/pricing';
import type { Customer } from '../core/types';
import { success } from '../lib/haptics';
import { deletePhotos } from '../lib/media';
import { activeTruck, freeLeft, useStore } from '../store/store';
import { Button, Field, Page, Section, T } from '../ui/kit';
import { Photos } from '../ui/Photos';
import { useTheme } from '../ui/theme';

/** New quote when there is no id; edits a saved job's details when there is. */
export default function SaveScreen() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const job = useStore((s) => (id ? s.jobs[id] : undefined));
  const settings = useStore((s) => s.settings);
  const load = useStore((s) => s.draft.load);
  const { saveNew, updateDetails } = useStore.getState();
  const [c, setC] = useState<Customer>(job?.customer ?? { name: '', phone: '', email: '', address: '' });
  const [notes, setNotes] = useState(job?.notes ?? '');
  const [photos, setPhotos] = useState<string[]>(job?.photos ?? []);
  const edit = (patch: Partial<Customer>) => setC((was) => ({ ...was, ...patch }));
  const price = job ? null : estimate(load, activeTruck(settings), settings.rates).price;
  const left = freeLeft(settings);

  const save = () => {
    const details = { customer: { ...c, name: c.name.trim(), phone: formatPhone(c.phone), email: c.email.trim(), address: c.address.trim() }, notes: notes.trim(), photos };
    success();
    if (job) {
      deletePhotos(job.photos.filter((p) => !photos.includes(p)));
      updateDetails(job.id, details);
      router.back();
      return;
    }
    const newJob = saveNew(details);
    router.back();
    router.push({ pathname: '/job/[id]', params: { id: newJob } });
  };

  return (
    <Page>
      <Section>
        <Field label="Name" value={c.name} onChangeText={(name) => edit({ name })} autoComplete="off" textContentType="none" autoCapitalize="words" />
        <Field label="Phone" value={c.phone} onChangeText={(phone) => edit({ phone })} onBlur={() => setC((was) => ({ ...was, phone: formatPhone(was.phone) }))} keyboardType="phone-pad" returnKeyType="done" autoComplete="off" />
        <Field label="Pickup address" value={c.address} onChangeText={(address) => edit({ address })} autoCapitalize="words" autoComplete="off" />
        <Field label="Email" value={c.email} onChangeText={(email) => edit({ email })} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="off" />
      </Section>
      <Section title="Photos" note="They go on the quote, so nobody argues later about what was included.">
        <Photos names={photos} onChange={setPhotos} />
      </Section>
      <Field label="Notes for the customer" multiline value={notes} onChangeText={setNotes} placeholder="Gate code, what stays, what goes" />
      <Button label={price === null ? 'Save changes' : `Save quote for ${money(price)}`} onPress={save} />
      {price !== null && !settings.pro ? (
        <T v="small" color={t.muted} style={{ textAlign: 'center' }}>
          {left === 1 ? 'This is your last free quote.' : `${left} free quotes left.`}
        </T>
      ) : null}
    </Page>
  );
}
