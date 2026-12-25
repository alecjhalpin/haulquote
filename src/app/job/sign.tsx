import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { PanResponder, ScrollView, View } from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';
import { exactMoney, longDate } from '../../core/format';
import { jobTotals } from '../../core/jobs';
import { quoteExpiry } from '../../core/quote';
import { success } from '../../lib/haptics';
import { useForm } from '../../lib/useForm';
import { useStore } from '../../store/store';
import { Button, Field, T } from '../../ui/kit';
import { SIGN, useTheme } from '../../ui/theme';

const BOX = { w: 300, h: 120 };

export default function SignScreen() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const job = useStore((s) => s.jobs[id]);
  const business = useStore((s) => s.settings.business);
  const sign = useStore((s) => s.sign);
  const { form, latest, edit } = useForm(() => ({ name: job?.customer.name ?? '', path: '' }));
  const { name, path } = form;
  const [width, setWidth] = useState(0);
  const scale = useRef(1);
  scale.current = width ? BOX.w / width : 1;

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const p = at(e.nativeEvent.locationX, e.nativeEvent.locationY);
        // The tiny line makes a single tap leave a dot.
        edit({ path: `${latest.current.path}M${p} l0.1 0.1` });
      },
      onPanResponderMove: (e) => {
        const p = at(e.nativeEvent.locationX, e.nativeEvent.locationY);
        edit({ path: `${latest.current.path} L${p}` });
      },
    }),
  ).current;
  function at(x: number, y: number): string {
    const s = scale.current;
    const clamp = (n: number, max: number) => Math.min(max - 2, Math.max(2, n)).toFixed(1);
    return `${clamp(x * s, BOX.w)} ${clamp(y * s, BOX.h)}`;
  }

  if (!job) return null;
  const { total } = jobTotals(job);
  return (
    <ScrollView scrollEnabled={false} contentContainerStyle={{ padding: 16, gap: 20, maxWidth: 640, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
      <View style={{ backgroundColor: SIGN.good.face, borderRadius: 14, padding: 18, gap: 4 }}>
        <T color="#FFFFFF">{business.name || 'Your price'}</T>
        <T color="#FFFFFF" style={{ fontFamily: 'Overpass_800ExtraBold', fontSize: 40, lineHeight: 46 }}>{exactMoney(total)}</T>
        <T v="small" color="#FFFFFF">Loading, hauling and disposal. Good until {longDate(quoteExpiry(job, business))}.</T>
      </View>
      <Field label="Name" value={name} onChangeText={(typed) => edit({ name: typed })} autoCapitalize="words" autoComplete="off" />
      <View style={{ gap: 6 }}>
        <T v="smallStrong">Sign here to accept</T>
        <View
          {...pan.panHandlers}
          testID="signature"
          accessible
          accessibilityLabel="Signature box. Draw with a finger."
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          style={{ width: '100%', aspectRatio: BOX.w / BOX.h, backgroundColor: t.surface, borderRadius: 12, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}
        >
          <Svg width="100%" height="100%" viewBox={`0 0 ${BOX.w} ${BOX.h}`} pointerEvents="none">
            <Line x1={16} x2={BOX.w - 16} y1={94} y2={94} stroke={t.muted} strokeWidth={1} />
            <Path d={path || 'M0 0'} stroke={t.ink} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </View>
        {path ? <Button kind="plain" label="Start over" onPress={() => edit({ path: '' })} /> : null}
      </View>
      <Button label={`Accept ${exactMoney(total)}`} disabled={path.length < 40} onPress={() => {
        sign(job.id, { path: latest.current.path, name: latest.current.name.trim(), at: Date.now() });
        success();
        router.back();
      }} />
    </ScrollView>
  );
}
