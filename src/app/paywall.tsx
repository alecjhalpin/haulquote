import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, View } from 'react-native';
import { FREE_QUOTES } from '../store/schema';
import { store as shop } from '../iap/store';
import type { Plan } from '../iap/plans';
import { errorText, notify } from '../lib/dialog';
import { success } from '../lib/haptics';
import { PRIVACY_URL, TERMS_URL } from '../lib/links';
import { freeLeft, useStore } from '../store/store';
import { Button, Icon, Page, T } from '../ui/kit';
import { useTheme } from '../ui/theme';

const GETS = [
  ['Every quote you want', `Free covers ${FREE_QUOTES}. Pro never counts.`],
  ['Only your name on the paper', "The Haulworth line comes off your PDFs."],
  ['More than one truck', 'Switch trucks and the price follows.'],
  ['Last month, this year, and a spreadsheet', 'Your real profit, ready for tax time.'],
];

const perMonth = (p: Plan): string | null => {
  if (p.period !== 'year' || !p.amount) return null;
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: p.currency }).format(p.amount / 12);
  } catch {
    return null;
  }
};

export default function Paywall() {
  const t = useTheme();
  const settings = useStore((s) => s.settings);
  const setPro = useStore((s) => s.setPro);
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null);

  const load = useCallback(() => {
    setFailed(false);
    setPlans(null);
    shop.plans().then(
      (found) => {
        setPlans(found);
        setPick(found[0]?.id ?? null);
        setFailed(!found.length);
      },
      () => setFailed(true),
    );
  }, []);
  useEffect(load, [load]);

  const plan = plans?.find((p) => p.id === pick);
  const done = () => {
    setPro(true);
    success();
    router.back();
  };
  const buy = async () => {
    if (!plan) return;
    setBusy('buy');
    try {
      const result = await shop.buy(plan.id);
      if (result === 'purchased') done();
      if (result === 'pending') notify('Waiting for approval', 'Pro turns on by itself once the purchase is approved.');
    } catch (e) {
      notify("That didn't go through", errorText(e));
    } finally {
      setBusy(null);
    }
  };
  const restore = async () => {
    setBusy('restore');
    try {
      if (await shop.restore()) done();
      else notify('Nothing to restore', "We couldn't find an active Haulworth Pro subscription for this Apple Account.");
    } catch (e) {
      notify("Couldn't reach the App Store", errorText(e));
    } finally {
      setBusy(null);
    }
  };
  const out = freeLeft(settings) === 0;
  const unit = plan?.period === 'year' ? 'year' : 'month';

  return (
    <Page gap={20}>
      <View style={{ gap: 6 }}>
        <T v="title">{out ? `That's your ${FREE_QUOTES} free quotes` : 'Haulworth Pro'}</T>
        <T color={t.muted}>One heavy load priced right pays for the year.</T>
      </View>
      <View style={{ gap: 14 }}>
        {GETS.map(([head, body]) => (
          <View key={head} style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ paddingTop: 3 }}><Icon name="check" size={17} color={t.tint} /></View>
            <View style={{ flex: 1 }}>
              <T v="strong">{head}</T>
              <T v="small" color={t.muted}>{body}</T>
            </View>
          </View>
        ))}
      </View>
      {plans?.length ? (
        <View style={{ gap: 10 }} accessibilityRole="radiogroup">
          {plans.map((p) => {
            const on = p.id === pick;
            const each = perMonth(p);
            return (
              <Pressable key={p.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setPick(p.id)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, borderWidth: 2, borderColor: on ? t.tint : t.line, backgroundColor: t.surface, padding: 14 }}>
                <View style={{ flex: 1 }}>
                  <T v="strong">{p.period === 'year' ? 'Yearly' : 'Monthly'}</T>
                  <T v="small" color={t.muted}>
                    {p.trialDays ? `Free for ${p.trialDays} days, then ${p.price} a year` : each ? `Works out to ${each} a month` : 'Cancel any time'}
                  </T>
                </View>
                <T v="head">{p.price}<T v="small" color={t.muted}>/{p.period === 'year' ? 'yr' : 'mo'}</T></T>
              </Pressable>
            );
          })}
        </View>
      ) : failed ? (
        <View style={{ gap: 10 }}>
          <T>The App Store isn't answering. Check your connection and try again.</T>
          <Button kind="secondary" label="Try again" onPress={load} />
        </View>
      ) : (
        <ActivityIndicator color={t.tint} style={{ paddingVertical: 40 }} />
      )}
      {plan ? (
        <>
          <Button busy={busy === 'buy'} disabled={busy !== null} label={plan.trialDays ? `Start ${plan.trialDays} days free` : `Subscribe for ${plan.price} a ${unit}`} onPress={() => void buy()} />
          <T v="small" color={t.muted} style={{ textAlign: 'center' }}>
            {plan.trialDays ? `${plan.price} a year after the ${plan.trialDays} free days. ` : ''}
            Renews every {unit} until you cancel. Cancel in your Apple Account settings at least a day before it renews.
          </T>
        </>
      ) : null}
      <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', columnGap: 4 }}>
        <Button kind="plain" busy={busy === 'restore'} disabled={busy !== null} label="Restore purchase" onPress={() => void restore()} style={{ paddingHorizontal: 10 }} />
        <Button kind="plain" label="Terms" onPress={() => void Linking.openURL(TERMS_URL)} style={{ paddingHorizontal: 10 }} />
        <Button kind="plain" label="Privacy" onPress={() => void Linking.openURL(PRIVACY_URL)} style={{ paddingHorizontal: 10 }} />
      </View>
    </Page>
  );
}
