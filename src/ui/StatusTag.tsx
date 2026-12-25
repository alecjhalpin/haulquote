import { View } from 'react-native';
import { STATUS_LABEL } from '../core/jobs';
import type { JobStatus } from '../core/types';
import { T } from './kit';
import { SIGN, useTheme } from './theme';

export function StatusTag({ status }: { status: JobStatus }) {
  const t = useTheme();
  const look: Record<JobStatus, { bg: string; ink: string }> = {
    quoted: { bg: t.line, ink: t.ink },
    booked: { bg: t.tintSoft, ink: t.tint },
    done: { bg: SIGN.thin.face, ink: SIGN.thin.ink },
    paid: { bg: SIGN.good.face, ink: SIGN.good.ink },
    lost: { bg: 'transparent', ink: t.muted },
  };
  return (
    <View style={{ backgroundColor: look[status].bg, borderRadius: 7, paddingHorizontal: status === 'lost' ? 0 : 9, paddingTop: 4, paddingBottom: 2 }}>
      <T v="smallStrong" color={look[status].ink} maxFontSizeMultiplier={1.3}>{STATUS_LABEL[status]}</T>
    </View>
  );
}
