import { formatPhone } from '../../core/format';
import { useStore } from '../../store/store';
import { Field, NumberField, Page } from '../../ui/kit';

export default function BusinessScreen() {
  const b = useStore((s) => s.settings.business);
  const set = useStore((s) => s.setBusiness);
  return (
    <Page>
      <Field label="Business name" value={b.name} onChangeText={(name) => set({ name })} autoCapitalize="words" autoComplete="organization" />
      <Field label="Phone" value={b.phone} onChangeText={(phone) => set({ phone })} onBlur={() => set({ phone: formatPhone(useStore.getState().settings.business.phone) })} keyboardType="phone-pad" returnKeyType="done" autoComplete="tel" />
      <Field label="Email" value={b.email} onChangeText={(email) => set({ email })} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
      <Field label="License number" hint="Leave blank if your state doesn't need one." value={b.license} onChangeText={(license) => set({ license })} autoCapitalize="characters" autoCorrect={false} />
      <NumberField label="Quotes are good for" suffix="days" value={b.validDays} onChange={(n) => set({ validDays: Math.min(365, Math.max(1, n)) })} />
      <Field label="Terms on every quote" multiline value={b.terms} onChangeText={(terms) => set({ terms })} />
    </Page>
  );
}
