import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { exactMoney, jobNumber, shortDate } from '../../core/format';
import { jobTotals } from '../../core/jobs';
import type { Job, JobStatus } from '../../core/types';
import { useStore } from '../../store/store';
import { Button, Empty, Field, Segments, T } from '../../ui/kit';
import { StatusTag } from '../../ui/StatusTag';
import { useTheme } from '../../ui/theme';

type Filter = 'open' | 'unpaid' | 'paid' | 'lost';
const SHOWS: Record<Filter, JobStatus[]> = { open: ['quoted', 'booked'], unpaid: ['done'], paid: ['paid'], lost: ['lost'] };
const NOTHING: Record<Filter, { title: string; body: string }> = {
  open: { title: 'No open quotes', body: 'Quotes you save land here until the job is done.' },
  unpaid: { title: 'Nobody owes you', body: 'Finished jobs wait here until you mark them paid.' },
  paid: { title: 'No paid jobs yet', body: 'Mark a finished job paid and it moves here.' },
  lost: { title: 'No lost quotes', body: "When someone says no, log why. It shows up in your win rate." },
};

export default function JobsScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const jobs = useStore((s) => s.jobs);
  const [filter, setFilter] = useState<Filter>('open');
  const [query, setQuery] = useState('');
  const all = useMemo(() => Object.values(jobs).sort((a, b) => b.createdAt - a.createdAt), [jobs]);
  const q = query.trim().toLowerCase();
  const list = q
    ? all.filter((j) => [j.customer.name, j.customer.address, j.customer.phone, jobNumber(j.number)].some((x) => x.toLowerCase().includes(q)))
    : all.filter((j) => SHOWS[filter].includes(j.status));
  const count = (f: Filter) => all.filter((j) => SHOWS[f].includes(j.status)).length;
  const label = (name: string, f: Filter) => (count(f) ? `${name} ${count(f)}` : name);

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: t.bg }}
      contentContainerStyle={{ padding: 16, paddingTop: insets.top + 12, paddingBottom: 32, maxWidth: 640, width: '100%', alignSelf: 'center' }}
      contentInsetAdjustmentBehavior="never"
      contentInset={{ bottom: insets.bottom }}
      keyboardShouldPersistTaps="handled"
      data={list}
      keyExtractor={(j) => j.id}
      ListHeaderComponent={
        <View style={{ gap: 14, paddingBottom: 14 }}>
          <T v="title">Jobs</T>
          {all.length > 6 ? (
            <Field label="Find a job" placeholder="Name, address or number" value={query} onChangeText={setQuery} autoCorrect={false} clearButtonMode="while-editing" />
          ) : null}
          {q ? null : (
            <Segments value={filter} onChange={setFilter} options={[
              { value: 'open', label: label('Open', 'open') },
              { value: 'unpaid', label: label('Unpaid', 'unpaid') },
              { value: 'paid', label: 'Paid' },
              { value: 'lost', label: 'Lost' },
            ]} />
          )}
        </View>
      }
      ListEmptyComponent={
        q ? (
          <Empty title="No match" body={`Nothing found for "${query.trim()}".`} />
        ) : (
          <Empty {...NOTHING[filter]} action={filter === 'open' ? <Button label="Quote a job" onPress={() => router.navigate('/')} /> : undefined} />
        )
      }
      renderItem={({ item, index }) => <JobRow job={item} first={index === 0} last={index === list.length - 1} />}
    />
  );
}

function JobRow({ job, first, last }: { job: Job; first: boolean; last: boolean }) {
  const t = useTheme();
  const amount = job.actuals?.collected ?? jobTotals(job).total;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/job/[id]', params: { id: job.id } })}
      style={({ pressed }) => [styles.row, {
        backgroundColor: t.surface, opacity: pressed ? 0.7 : 1, borderTopColor: t.line, borderTopWidth: first ? 0 : StyleSheet.hairlineWidth,
        borderTopLeftRadius: first ? 14 : 0, borderTopRightRadius: first ? 14 : 0,
        borderBottomLeftRadius: last ? 14 : 0, borderBottomRightRadius: last ? 14 : 0,
      }]}
    >
      <View style={{ flex: 1, minWidth: 0 }}>
        <T v="strong" numberOfLines={1}>{job.customer.name || jobNumber(job.number)}</T>
        <T v="small" color={t.muted} numberOfLines={1}>
          {shortDate(job.createdAt)}{job.customer.address ? `, ${job.customer.address}` : ''}
        </T>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 3 }}>
        <T v="strong" style={{ fontVariant: ['tabular-nums'] }}>{exactMoney(amount)}</T>
        <StatusTag status={job.status} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, minHeight: 72 },
});
