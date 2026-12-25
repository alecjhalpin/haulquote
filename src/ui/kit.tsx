import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { tick } from '../lib/haptics';
import { FONT, useTheme } from './theme';

type Variant = 'title' | 'head' | 'body' | 'strong' | 'small' | 'smallStrong';
const TYPE: Record<Variant, TextStyle> = {
  title: { fontFamily: FONT.extra, fontSize: 30, lineHeight: 36, letterSpacing: -0.4 },
  head: { fontFamily: FONT.bold, fontSize: 19, lineHeight: 25 },
  body: { fontFamily: FONT.regular, fontSize: 16, lineHeight: 23 },
  strong: { fontFamily: FONT.semi, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: FONT.regular, fontSize: 14, lineHeight: 20 },
  smallStrong: { fontFamily: FONT.semi, fontSize: 14, lineHeight: 20 },
};

export function T({
  v = 'body', color, style, ...rest
}: TextProps & { v?: Variant; color?: string | undefined }) {
  const t = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={1.5}
      accessibilityRole={v === 'title' || v === 'head' ? 'header' : undefined}
      {...rest}
      style={[TYPE[v], { color: color ?? t.ink }, style]}
    />
  );
}

const ICONS = {
  add: { ios: 'plus', web: 'add' },
  minus: { ios: 'minus', web: 'remove' },
  close: { ios: 'xmark', web: 'close' },
  check: { ios: 'checkmark', web: 'check' },
  next: { ios: 'chevron.right', web: 'chevron_right' },
  down: { ios: 'chevron.down', web: 'expand_more' },
  updown: { ios: 'chevron.up.chevron.down', web: 'unfold_more' },
  search: { ios: 'magnifyingglass', web: 'search' },
  call: { ios: 'phone.fill', web: 'call' },
  text: { ios: 'message.fill', web: 'sms' },
  map: { ios: 'map.fill', web: 'map' },
  camera: { ios: 'camera.fill', web: 'photo_camera' },
  photo: { ios: 'photo.fill', web: 'image' },
  send: { ios: 'square.and.arrow.up', web: 'ios_share' },
  sign: { ios: 'signature', web: 'draw' },
  truck: { ios: 'truck.box.fill', web: 'local_shipping' },
  jobs: { ios: 'list.bullet.clipboard.fill', web: 'assignment' },
  money: { ios: 'dollarsign.circle.fill', web: 'paid' },
  setup: { ios: 'gearshape.fill', web: 'settings' },
  quote: { ios: 'scalemass.fill', web: 'scale' },
  trash: { ios: 'trash', web: 'delete' },
  warn: { ios: 'exclamationmark.triangle.fill', web: 'warning' },
} as const satisfies Record<string, { ios: string; web: string }>;
export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20, color }: { name: IconName; size?: number; color?: string }) {
  const t = useTheme();
  const i = ICONS[name];
  // iOS gives symbols spoken names of their own, so a button would read "Add, Add a couch".
  return (
    <View aria-hidden>
      <SymbolView
        name={{ ios: i.ios, android: i.web, web: i.web } as SymbolViewProps['name']}
        size={size}
        tintColor={color ?? t.ink}
        weight="semibold"
        style={{ width: size, height: size }}
      />
    </View>
  );
}

export function Button({
  label, onPress, kind = 'primary', icon, busy = false, disabled = false, style,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'plain' | 'danger';
  icon?: IconName;
  busy?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const face = kind === 'primary' ? t.tint : kind === 'secondary' ? t.tintSoft : 'transparent';
  const ink = kind === 'primary' ? t.onTint : kind === 'danger' ? t.danger : t.tint;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: face, opacity: disabled ? 0.45 : pressed ? 0.75 : 1 },
        kind === 'plain' || kind === 'danger' ? { minHeight: 44 } : null,
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={ink} />
      ) : (
        <>
          {icon ? <Icon name={icon} size={18} color={ink} /> : null}
          <T v="strong" color={ink} style={styles.buttonText}>
            {label}
          </T>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({
  name, label, onPress, size = 44, color, face, disabled = false,
}: {
  name: IconName;
  label: string;
  onPress: () => void;
  size?: number;
  color?: string;
  face?: string;
  disabled?: boolean;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => ({
        width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
        backgroundColor: face ?? t.tintSoft, opacity: disabled ? 0.35 : pressed ? 0.65 : 1,
      })}
    >
      <Icon name={name} size={Math.round(size * 0.42)} color={color ?? t.tint} />
    </Pressable>
  );
}

/** Press once for one step, hold to keep going. */
export function useRepeat(action: () => void, enabled = true) {
  const latest = useRef(action);
  latest.current = action;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);
  useEffect(() => {
    if (!enabled) stop();
  }, [enabled]);
  return {
    onPressIn: () => {
      held.current = false;
      const again = (wait: number) => {
        timer.current = setTimeout(() => {
          held.current = true;
          latest.current();
          again(Math.max(45, wait * 0.8));
        }, wait);
      };
      again(380);
    },
    onPressOut: stop,
    onPress: () => {
      if (!held.current) latest.current();
    },
  };
}

function StepButton({ name, label, onStep, disabled }: { name: IconName; label: string; onStep: () => void; disabled: boolean }) {
  const t = useTheme();
  const press = useRepeat(() => {
    tick();
    onStep();
  }, !disabled);
  return (
    <Pressable
      {...press}
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={4}
      style={({ pressed }) => [styles.step, { backgroundColor: t.tintSoft, opacity: disabled ? 0.35 : pressed ? 0.6 : 1 }]}
    >
      <Icon name={name} size={16} color={t.tint} />
    </Pressable>
  );
}

export function Stepper({
  value, onChange, name, step = 1, min = 0, max = 999, format = String, dim = false,
}: {
  value: number;
  onChange: (n: number) => void;
  name: string;
  step?: number;
  min?: number;
  max?: number;
  format?: (n: number) => string;
  dim?: boolean;
}) {
  const t = useTheme();
  const move = (dir: 1 | -1) => {
    const next = dir > 0 ? Math.floor(value / step + 1e-6) * step + step : Math.ceil(value / step - 1e-6) * step - step;
    onChange(Math.min(max, Math.max(min, Math.round(next * 1000) / 1000)));
  };
  return (
    <View style={styles.stepper}>
      <StepButton name="minus" label={`Less ${name}`} disabled={value <= min} onStep={() => move(-1)} />
      <T v="strong" color={dim ? t.muted : t.ink} style={styles.stepValue} numberOfLines={1} accessibilityLabel={`${name}: ${format(value)}`}>
        {format(value)}
      </T>
      <StepButton name="add" label={`More ${name}`} disabled={value >= max} onStep={() => move(1)} />
    </View>
  );
}

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={[styles.panel, { backgroundColor: t.surface }, style]}>{children}</View>;
}

export function Section({ title, note, children }: { title?: string; note?: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ gap: 8 }}>
      {title ? <T v="head">{title}</T> : null}
      {children}
      {note ? (
        <T v="small" color={t.muted}>
          {note}
        </T>
      ) : null}
    </View>
  );
}

/** One line in a panel. Tappable rows get a chevron. */
export function Row({
  label, detail, value, right, onPress, first = false, swatch, danger = false,
}: {
  label: string;
  detail?: string | undefined;
  value?: string;
  right?: ReactNode;
  onPress?: () => void;
  first?: boolean;
  swatch?: string;
  danger?: boolean;
}) {
  const t = useTheme();
  const body = (
    <>
      {swatch ? <View style={[styles.swatch, { backgroundColor: swatch }]} /> : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <T v="body" color={danger ? t.danger : t.ink}>
          {label}
        </T>
        {detail ? (
          <T v="small" color={t.muted}>
            {detail}
          </T>
        ) : null}
      </View>
      {value ? (
        <T v="body" color={onPress ? t.muted : t.ink} style={styles.value} numberOfLines={1}>
          {value}
        </T>
      ) : null}
      {right}
      {onPress && !right ? <Icon name="next" size={13} color={t.muted} /> : null}
    </>
  );
  const look = [styles.row, first ? null : { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.line }];
  return onPress ? (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [look, { opacity: pressed ? 0.6 : 1 }]}>
      {body}
    </Pressable>
  ) : (
    <View style={look}>{body}</View>
  );
}

export function Field({
  label, hint, error, multiline = false, style, ...rest
}: TextInputProps & { label: string; hint?: string; error?: string | undefined; multiline?: boolean }) {
  const t = useTheme();
  return (
    <View style={[{ gap: 6 }, style as StyleProp<ViewStyle>]}>
      <T v="smallStrong">{label}</T>
      <TextInput
        accessibilityLabel={label}
        testID={`field-${label}`}
        placeholderTextColor={t.muted}
        maxFontSizeMultiplier={1.5}
        multiline={multiline}
        {...rest}
        style={[
          styles.input,
          { color: t.ink, backgroundColor: t.surface, borderColor: error ? t.danger : t.line },
          multiline ? { minHeight: 96, paddingTop: 12, textAlignVertical: 'top' } : null,
        ]}
      />
      {error || hint ? (
        <T v="small" color={error ? t.danger : t.muted}>
          {error ?? hint}
        </T>
      ) : null}
    </View>
  );
}

/** Text box for a number. Empty counts as zero; junk characters never get in. */
export function NumberField({
  label, value, onChange, prefix, suffix, hint, decimals = 0, style,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  prefix?: string;
  suffix?: string;
  hint?: string;
  decimals?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const show = (n: number) => String(Math.round(n * 10 ** decimals) / 10 ** decimals);
  // The box itself only ever holds what's being typed. The saved number is its placeholder, so there's
  // no old text to clear or select first, and a fast typist can't lose a digit.
  const [text, setText] = useState('');
  const [focus, setFocus] = useState(false);
  const clear = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(clear.current), []);
  return (
    <View style={[{ gap: 6 }, style]}>
      <T v="smallStrong">{label}</T>
      <View style={[styles.input, styles.numberBox, { backgroundColor: t.surface, borderColor: focus ? t.tint : t.line }]}>
        {prefix ? <T color={t.muted}>{prefix}</T> : null}
        <TextInput
          accessibilityLabel={label}
          testID={`field-${label}`}
          value={text}
          placeholder={show(value)}
          placeholderTextColor={focus ? t.muted : t.ink}
          maxFontSizeMultiplier={1.5}
          keyboardType={decimals ? 'decimal-pad' : 'number-pad'}
          // Without this, iPhone number pads have no way to close.
          returnKeyType="done"
          onFocus={() => {
            clearTimeout(clear.current);
            setFocus(true);
          }}
          onBlur={() => {
            setFocus(false);
            // When iOS restarts its keyboard, the box loses focus for a moment in the middle of a number.
            clear.current = setTimeout(() => setText(''), 500);
          }}
          onChangeText={(raw) => {
            const clean = raw.replace(',', '.').replace(decimals ? /[^0-9.]/g : /[^0-9]/g, '').replace(/(\..*)\./g, '$1');
            setText(clean);
            const n = Number(clean);
            onChange(Number.isFinite(n) ? n : 0);
          }}
          style={[styles.numberInput, { color: t.ink }]}
        />
        {suffix ? <T color={t.muted}>{suffix}</T> : null}
      </View>
      {hint ? (
        <T v="small" color={t.muted}>
          {hint}
        </T>
      ) : null}
    </View>
  );
}

export function Segments<V extends string>({
  options, value, onChange,
}: {
  options: { value: V; label: string }[];
  value: V;
  onChange: (v: V) => void;
}) {
  const t = useTheme();
  return (
    <View style={[styles.segments, { backgroundColor: t.line }]} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => {
              tick();
              onChange(o.value);
            }}
            style={[styles.segment, on ? { backgroundColor: t.surface } : null]}
          >
            <T v="smallStrong" color={on ? t.ink : t.muted} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {o.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Page({ children, gap = 24, bottom = 40 }: { children: ReactNode; gap?: number; bottom?: number }) {
  const t = useTheme();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: t.bg }}
      contentContainerStyle={{ padding: 16, gap, paddingBottom: bottom, maxWidth: 640, width: '100%', alignSelf: 'center' }}
      contentInsetAdjustmentBehavior="automatic"
      automaticallyAdjustKeyboardInsets
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={styles.empty}>
      <T v="head">{title}</T>
      <T color={t.muted}>{body}</T>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52, borderRadius: 12, paddingHorizontal: 18, paddingVertical: 10, flexDirection: 'row', gap: 8,
    alignItems: 'center', justifyContent: 'center',
  },
  buttonText: { textAlign: 'center', flexShrink: 1 },
  step: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stepValue: { minWidth: 62, textAlign: 'center', fontVariant: ['tabular-nums'] },
  panel: { borderRadius: 14, paddingHorizontal: 16, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54, paddingVertical: 8 },
  value: { flexShrink: 1, textAlign: 'right', fontVariant: ['tabular-nums'] },
  swatch: { width: 14, height: 14, borderRadius: 4 },
  input: {
    borderWidth: 1, borderRadius: 10, minHeight: 48, paddingHorizontal: 14, fontFamily: FONT.regular, fontSize: 16,
  },
  numberBox: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  numberInput: { flex: 1, minWidth: 0, minHeight: 46, fontFamily: FONT.semi, fontSize: 16, padding: 0, outlineWidth: 0 } as TextStyle,
  segments: { flexDirection: 'row', borderRadius: 11, padding: 3 },
  segment: { flex: 1, minHeight: 36, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  empty: { gap: 10, paddingVertical: 28, alignItems: 'flex-start' },
});
