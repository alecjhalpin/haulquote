import { Stack, router, useLocalSearchParams } from 'expo-router';
import * as StoreReview from 'expo-store-review';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { exactMoney, jobNumber, lbs, longDate, money, truckShare, yards } from '../../core/format';
import { STATUS_LABEL, jobEstimate, jobResult, jobTotals } from '../../core/jobs';
import { quoteHtml, quoteLines, quoteText } from '../../core/quote';
import type { Job, LostReason } from '../../core/types';
import { choose, confirm, errorText, notify } from '../../lib/dialog';
import { success } from '../../lib/haptics';
import { deletePhotos, photoDataUri } from '../../lib/media';
import { callPhone, openMaps, sendText, sharePdf } from '../../lib/share';
import { useStore } from '../../store/store';
import { CostBreakdown } from '../../ui/CostBreakdown';
import { Button, Empty, IconButton, Page, Panel, Row, Section, T } from '../../ui/kit';
import { Photos } from '../../ui/Photos';
import { StatusTag } from '../../ui/StatusTag';
import { useTheme } from '../../ui/theme';

const LOST: { value: LostReason; label: string }[] = [
  { value: 'price', label: 'Too expensive' },
  { value: 'competitor', label: 'Went with someone else' },
  { value: 'timing', label: "Timing didn't work" },
  { value: 'ghosted', label: 'Never heard back' },
];

export default function JobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const job = useStore((s) => s.jobs[id]);
  if (!job) {
    return (
      <Page>
        <Empty title="This job is gone" body="It was deleted from this phone." action={<Button label="See all jobs" onPress={() => router.dismissTo('/jobs')} />} />
      </Page>
    );
  }
  return <JobView job={job} />;
}

function JobView({ job }: { job: Job }) {
  const t = useTheme();
  const { business, pro, askedForReview } = useStore((s) => s.settings);
  const { setStatus, editJobLoad, remove, markReviewAsked, updateDetails } = useStore.getState();
  const [sending, setSending] = useState(false);
  const est = jobEstimate(job);
  const { total, tax } = jobTotals(job);
  const real = jobResult(job);
  const c = job.customer;
  const doc = job.status === 'paid' ? 'receipt' : job.status === 'done' ? 'invoice' : 'quote';
  const closed = job.status === 'done' || job.status === 'paid';
  const shown = closed && job.actuals ? job.actuals.collected : total;

  const send = async () => {
    if (!business.name.trim()) {
      const next = await choose('Your name is not on this yet', [
        { value: 'add', label: 'Add my business name' },
        { value: 'send', label: 'Send it anyway' },
      ]);
      if (next === 'add') router.push('/setup/business');
      if (next !== 'send') return;
    }
    setSending(true);
    try {
      const photos = (await Promise.all(job.photos.map(photoDataUri))).filter((p): p is string => p !== null);
      const name = `${doc[0]!.toUpperCase()}${doc.slice(1)}-${String(job.number).padStart(4, '0')}.pdf`;
      await sharePdf(quoteHtml(job, business, { photos, branded: !pro }), name);
    } catch (e) {
      notify(`Couldn't make the ${doc}`, errorText(e));
    } finally {
      setSending(false);
    }
  };
  const paid = async () => {
    setStatus(job.id, 'paid');
    success();
    // Getting paid is the best moment this app has, so it's the only time we ask.
    if (!askedForReview && (await StoreReview.hasAction().catch(() => false))) {
      markReviewAsked();
      setTimeout(() => void StoreReview.requestReview().catch(() => undefined), 900);
    }
  };
  const lose = async () => {
    const why = await choose<LostReason>('What happened?', LOST);
    if (why) setStatus(job.id, 'lost', why);
  };
  const destroy = async () => {
    if (!(await confirm(`Delete ${c.name || jobNumber(job.number)}?`, 'The quote, photos and numbers are removed from this phone for good.', 'Delete', true))) return;
    router.back();
    deletePhotos(job.photos);
    remove(job.id);
  };

  return (
    <>
      <Stack.Screen options={{ title: jobNumber(job.number) }} />
      <Page>
        <View style={{ gap: 6 }}>
          <View style={styles.headline}>
            <T v="title" style={{ flex: 1 }}>{c.name || 'No name yet'}</T>
            <StatusTag status={job.status} />
          </View>
          <View style={styles.headline}>
            <T v="title" color={t.tint} style={{ fontVariant: ['tabular-nums'] }}>{exactMoney(shown)}</T>
            <T v="small" color={t.muted} style={{ flex: 1 }}>
              {truckShare(est.fill)}{tax > 0 && !closed ? `, includes ${exactMoney(tax)} tax` : ''}{'\n'}
              {closed && job.closedAt ? `Finished ${longDate(job.closedAt)}` : `Quoted ${longDate(job.createdAt)}`}
            </T>
          </View>
        </View>

        {c.phone || c.address ? (
          <Panel>
            {c.phone ? (
              <Row first label={c.phone} right={
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <IconButton size={40} name="text" label="Text the price" onPress={() => void sendText(quoteText(job, business), c.phone)} />
                  <IconButton size={40} name="call" label="Call" onPress={() => void callPhone(c.phone)} />
                </View>
              } />
            ) : null}
            {c.address ? (
              <Row first={!c.phone} label={c.address} right={<IconButton size={40} name="map" label="Open in Maps" onPress={() => void openMaps(c.address)} />} />
            ) : null}
          </Panel>
        ) : null}

        <View style={{ gap: 10 }}>
          {job.status === 'quoted' ? (
            <>
              <Button icon="text" label="Text the price" onPress={() => void sendText(quoteText(job, business), c.phone)} />
              <Button icon="send" kind="secondary" label="Send PDF quote" busy={sending} onPress={() => void send()} />
              <Button icon="sign" kind="secondary" label="Get a signature" onPress={() => router.push({ pathname: '/job/sign', params: { id: job.id } })} />
              <View style={styles.pair}>
                <Button kind="plain" style={{ flex: 1 }} label="They said yes" onPress={() => { success(); setStatus(job.id, 'booked'); }} />
                <Button kind="plain" style={{ flex: 1 }} label="They said no" onPress={() => void lose()} />
              </View>
            </>
          ) : null}
          {job.status === 'booked' ? (
            <>
              <Button icon="check" label="Finish the job" onPress={() => router.push({ pathname: '/job/close', params: { id: job.id } })} />
              {job.signature ? null : (
                <Button icon="sign" kind="secondary" label="Get a signature" onPress={() => router.push({ pathname: '/job/sign', params: { id: job.id } })} />
              )}
              <Button icon="send" kind="secondary" label="Send PDF quote" busy={sending} onPress={() => void send()} />
              <Button kind="plain" label="They cancelled" onPress={() => void lose()} />
            </>
          ) : null}
          {job.status === 'done' ? (
            <>
              <Button icon="check" label={`Got paid ${exactMoney(shown)}`} onPress={() => void paid()} />
              <Button icon="send" kind="secondary" label="Send invoice" busy={sending} onPress={() => void send()} />
            </>
          ) : null}
          {job.status === 'paid' ? <Button icon="send" kind="secondary" label="Send receipt" busy={sending} onPress={() => void send()} /> : null}
          {job.status === 'lost' ? (
            <>
              <T color={t.muted}>{LOST.find((l) => l.value === job.lostReason)?.label ?? 'Lost'}.</T>
              <Button kind="secondary" label="They changed their mind" onPress={() => setStatus(job.id, 'quoted')} />
            </>
          ) : null}
        </View>

        <Section title={real.actual ? 'What it really made' : 'What you should make'}>
          {real.actual && job.actuals ? (
            <CostBreakdown price={real.revenue} labor={est.crew * job.actuals.hours * job.rates.wage} disposal={job.actuals.disposal}
              truck={est.cost.truck} laborNote={`${est.crew} people × ${job.actuals.hours} hr`} keepLabel="You kept" />
          ) : (
            <CostBreakdown price={est.price} labor={est.cost.labor} disposal={est.cost.disposal} truck={est.cost.truck}
              laborNote={`${est.crew} people × ${est.hours} hr`} />
          )}
          {real.actual ? (
            <T v="small" color={t.muted}>
              You expected to keep {money(est.profit)}{Math.abs(real.profit - est.profit) < 5 ? '. Right on.' : real.profit > est.profit ? `, so this one beat it by ${money(real.profit - est.profit)}.` : `, so this one came up ${money(est.profit - real.profit)} short.`}
            </T>
          ) : null}
        </Section>

        <Section title="The load">
          <Panel>
            {quoteLines(job).map((l, i) => <Row key={`${l.label}${i}`} first={i === 0} label={l.label} value={l.detail} />)}
            <Row label="On the truck" detail={job.truck.name} value={`${yards(est.yards)}, ${lbs(est.lbs)}`} />
          </Panel>
          {closed ? null : (
            <Button kind="plain" label="Change the load or price" onPress={() => { editJobLoad(job.id); router.dismissTo('/'); }} />
          )}
        </Section>

        <Section title="Photos">
          <Photos names={job.photos} onChange={(photos) => {
            deletePhotos(job.photos.filter((p) => !photos.includes(p)));
            updateDetails(job.id, { customer: c, notes: job.notes, photos });
          }} />
        </Section>

        {job.notes ? <Section title="Notes"><T>{job.notes}</T></Section> : null}

        {job.signature ? (
          <Section title="Signature" note={`Signed by ${job.signature.name || c.name || 'the customer'}, ${longDate(job.signature.at)}`}>
            <Panel>
              <Svg width="100%" height={120} viewBox="0 0 300 120">
                <Path d={job.signature.path} stroke={t.ink} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </Panel>
          </Section>
        ) : null}

        <Panel>
          <Row first label="Edit customer and notes" onPress={() => router.push({ pathname: '/save', params: { id: job.id } })} />
          {closed ? <Row label="Fix the final numbers" onPress={() => router.push({ pathname: '/job/close', params: { id: job.id } })} /> : null}
          {closed ? <Row label="Reopen this job" onPress={async () => {
            if (await confirm('Reopen this job?', `It goes back to ${STATUS_LABEL.booked.toLowerCase()} and the final numbers are cleared.`, 'Reopen')) setStatus(job.id, 'booked');
          }} /> : null}
          <Row label="Delete this job" danger onPress={() => void destroy()} />
        </Panel>
      </Page>
    </>
  );
}

const styles = StyleSheet.create({
  headline: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pair: { flexDirection: 'row', gap: 10 },
});
