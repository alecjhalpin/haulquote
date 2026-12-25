import { useColorScheme } from 'react-native';

export const FONT = {
  regular: 'Overpass_400Regular',
  semi: 'Overpass_600SemiBold',
  bold: 'Overpass_700Bold',
  extra: 'Overpass_800ExtraBold',
} as const;

const light = {
  bg: '#EBEFED',
  surface: '#FFFFFF',
  sunken: '#F3F6F4',
  ink: '#14201B',
  muted: '#53615B',
  line: '#D3DAD6',
  tint: '#006747',
  onTint: '#FFFFFF',
  tintSoft: '#DCEBE4',
  danger: '#AE1F2B',
  limit: '#C8420A',
  limitSoft: '#FBE6DB',
  bed: '#DDE3E0',
  steel: '#3C4843',
  tire: '#1B2421',
};

export type Theme = typeof light & { dark: boolean };

const dark: typeof light = {
  bg: '#0D1311',
  surface: '#18201D',
  sunken: '#111816',
  ink: '#ECF2EF',
  muted: '#9DABA5',
  line: '#2B3632',
  tint: '#5CCB9F',
  onTint: '#08140F',
  tintSoft: '#17342A',
  danger: '#FF8A8F',
  limit: '#FF9A62',
  limitSoft: '#3A2318',
  bed: '#222C28',
  steel: '#7C8A84',
  tire: '#050807',
};

/** Road-sign colors. The same in light and dark, the way signs are. */
export const SIGN = {
  good: { face: '#006747', ink: '#FFFFFF' },
  thin: { face: '#FFC916', ink: '#14201B' },
  loss: { face: '#B3202C', ink: '#FFFFFF' },
  empty: { face: '#4E5A55', ink: '#FFFFFF' },
} as const;

export const themeFor = (scheme: string | null | undefined): Theme =>
  scheme === 'dark' ? { ...dark, dark: true } : { ...light, dark: false };

const LIGHT = themeFor('light');
const DARK = themeFor('dark');
export const useTheme = (): Theme => (useColorScheme() === 'dark' ? DARK : LIGHT);
