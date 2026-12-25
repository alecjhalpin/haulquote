import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { formatPhone, money } from '../core/format';
import { estimate } from '../core/pricing';
import { success } from '../lib/haptics';
import { deletePhotos } from '../lib/media';
import { useForm } from '../lib/useForm';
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
  const { form, latest, edit } = useForm(() => ({ name: '', phone: '', email: '', address: '', ...job?.customer, notes: job?.notes ?? '' }));
  const [photos, setPhotos] = useState<string[]>(job?.photos ?? []);
  const price = job ? null : estimate(load, activeTruck(settings), settings.rates).price;
  const left = freeLeft(settings);

  const save = () => {
    const { name, phone, email, address, notes } = latest.current;
    const details = { customer: { name: name.trim(), phone: formatPhone(phone), email: email.trim(), address: address.trim() }, notes: notes.trim(), photos };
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
        <Field label="Name" value={form.name} onChangeText={(name) => edit({ name })} autoComplete="off" textContentType="none" autoCapitalize="words" />
        <Field label="Phone" value={form.phone} onChangeText={(phone) => edit({ phone })} onBlur={() => edit({ phone: formatPhone(latest.current.phone) })} keyboardType="phone-pad" returnKeyType="done" autoComplete="off" />
        <Field label="Pickup address" value={form.address} onChangeText={(address) => edit({ address })} autoCapitalize="words" autoComplete="off" />
        <Field label="Email" value={form.email} onChangeText={(email) => edit({ email })} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="off" />
      </Section>
      <Section title="Photos" note="They go on the quote, so nobody argues later about what was included.">
        <Photos names={photos} onChange={setPhotos} />
      </Section>
      <Field label="Notes for the customer" multiline value={form.notes} onChangeText={(notes) => edit({ notes })} placeholder="Gate code, what stays, what goes" />
      <Button label={price === null ? 'Save changes' : `Save quote for ${money(price)}`} onPress={save} />
      {price !== null && !settings.pro ? (
        <T v="small" color={t.muted} style={{ textAlign: 'center' }}>
          {left === 1 ? 'This is your last free quote.' : `${left} free quotes left.`}
        </T>
      ) : null}
    </Page>
  );
}
