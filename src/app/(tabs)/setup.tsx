import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Linking, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { money, pct, yards } from '../../core/format';
import { capacityYards } from '../../core/pricing';
import { store as shop } from '../../iap/store';
import { confirm, errorText, notify } from '../../lib/dialog';
import { PRIVACY_URL, SUPPORT_URL, TERMS_URL } from '../../lib/links';
import { pickTextFile, shareFile } from '../../lib/share';
import { freeLeft, useStore } from '../../store/store';
import { Panel, Row, Section, T } from '../../ui/kit';
import { useTheme } from '../../ui/theme';

export default function SetupScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const s = useStore((x) => x.settings);
  const { exportBackup, importBackup } = useStore.getState();
  const { rates } = s;
  const left = freeLeft(s);

  const backup = async () => {
    try {
      const day = new Date().toISOString().slice(0, 10);
      await shareFile(`haulworth-backup-${day}.json`, exportBackup(), 'application/json', 'public.json');
    } catch (e) {
      notify("Couldn't make a backup", errorText(e));
    }
  };
  const bringBack = async () => {
    try {
      const text = await pickTextFile();
      if (text === null) return;
      if (!(await confirm('Restore this backup?', 'Its jobs are added to the ones here, and its prices and trucks replace yours.', 'Restore'))) return;
      const n = importBackup(text);
      notify('Backup restored', `${n} ${n === 1 ? 'job' : 'jobs'} read. Photos are not part of a backup file.`);
    } catch (e) {
      notify("Couldn't restore", errorText(e));
    }
  };
  const open = (url: string) => void Linking.openURL(url).catch(() => notify("Couldn't open the page", url));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: t.bg }}
      contentInsetAdjustmentBehavior="never"
      contentInset={{ bottom: insets.bottom }}
      contentContainerStyle={{ padding: 16, paddingTop: insets.top + 12, paddingBottom: 32, gap: 24, maxWidth: 640, width: '100%', alignSelf: 'center' }}
    >
      <T v="title">Setup</T>
      <Section title="How you price">
        <Panel>
          <Row first label="What you charge" value={`${money(rates.minimum)} to ${money(rates.tiers[7] ?? 0)}`} onPress={() => router.push('/setup/prices')} />
          <Row label="What a job costs you" value={`${money(rates.disposal.rate)} a ${rates.disposal.mode}`} onPress={() => router.push('/setup/costs')} />
          <Row label="Extra charges" value={String(rates.adders.length)} onPress={() => router.push('/setup/extras')} />
        </Panel>
      </Section>
      <Section title={s.trucks.length > 1 ? 'Trucks' : 'Truck'}>
        <Panel>
          {s.trucks.map((truck, i) => (
            <Row key={truck.id} first={i === 0} label={truck.name}
              detail={`${yards(capacityYards(truck))}, carries ${truck.payloadLbs.toLocaleString('en-US')} lb`}
              value={s.trucks.length > 1 && truck.id === s.activeTruckId ? 'In use' : ''}
              onPress={() => router.push({ pathname: '/setup/truck', params: { id: truck.id } })} />
          ))}
          <Row label="Add another truck" onPress={() => router.push(s.pro ? '/setup/truck' : '/paywall')} />
        </Panel>
      </Section>
      <Section title="Your business">
        <Panel>
          <Row first label={s.business.name || 'Add your name and phone'} detail="Printed on quotes and invoices" onPress={() => router.push('/setup/business')} />
        </Panel>
      </Section>
      <Section title="Plan">
        <Panel>
          {s.pro ? (
            <Row first label="Haulworth Pro" detail="Manage or cancel with Apple" onPress={() => void shop.manage().catch((e) => notify("Couldn't open subscriptions", errorText(e)))} />
          ) : (
            <Row first label="Get Haulworth Pro" detail={left ? `${left} of 5 free quotes left` : 'Free quotes used up'} onPress={() => router.push('/paywall')} />
          )}
        </Panel>
      </Section>
      <Section title="Your data" note="Everything stays on this phone. Nothing is sent to us, because there's no server to send it to.">
        <Panel>
          <Row first label="Save a backup file" onPress={() => void backup()} />
          <Row label="Restore from a backup" onPress={() => void bringBack()} />
        </Panel>
      </Section>
      <Section title="Help">
        <Panel>
          <Row first label="Get support" onPress={() => open(SUPPORT_URL)} />
          <Row label="Privacy policy" onPress={() => open(PRIVACY_URL)} />
          <Row label="Terms of use" onPress={() => open(TERMS_URL)} />
        </Panel>
      </Section>
      <T v="small" color={t.muted} style={{ textAlign: 'center' }}>
        Haulworth {Constants.expoConfig?.version ?? ''}. Quotes never keep less than {pct(rates.minMargin)}.
      </T>
    </ScrollView>
  );
}
