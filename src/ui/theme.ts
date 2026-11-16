import { useColorScheme } from 'react-native';

/** Color tones used for service icons. Each has a soft tile color and a strong icon color. */
export type Tone = 'red' | 'amber' | 'blue' | 'grey' | 'violet' | 'orange' | 'green' | 'teal';

const brand = {
  red: '#C8102E',
  redDeep: '#9E0B24',
};

const light = {
  ...brand,
  bg: '#F5F4F6',
  surface: '#FFFFFF',
  text: '#17161A',
  muted: '#7A7680',
  line: '#ECEAEE',
  chip: '#F2F1F4',
  accentText: '#B30F2A',
  ok: '#1F8A4C',
  okBg: '#E6F5EC',
  warn: '#B26A00',
  warnBg: '#FFF3DE',
  tile: {
    red: '#FDECEF', amber: '#FFF4E0', blue: '#EAF1FE', grey: '#EEEEF1',
    violet: '#F1ECFE', orange: '#FFEDE3', green: '#E7F6EE', teal: '#E3F5F6',
  } as Record<Tone, string>,
  icon: {
    red: '#C8102E', amber: '#C27C0E', blue: '#3567D6', grey: '#4A4851',
    violet: '#6D4BD8', orange: '#E05A1B', green: '#1F8A4C', teal: '#13838B',
  } as Record<Tone, string>,
};

export type Palette = typeof light;

const dark: Palette = {
  ...brand,
  bg: '#141216',
  surface: '#1F1C22',
  text: '#F3F1F5',
  muted: '#A39FA8',
  line: '#2D2930',
  chip: '#2A262D',
  accentText: '#FF6B80',
  ok: '#5BD08E',
  okBg: '#16301F',
  warn: '#F2B04E',
  warnBg: '#33270F',
  tile: {
    red: '#3A1820', amber: '#362A14', blue: '#18243C', grey: '#2B282F',
    violet: '#271F3D', orange: '#3A2216', green: '#15301F', teal: '#123134',
  },
  icon: {
    red: '#FF6B80', amber: '#F2B04E', blue: '#7FA6FF', grey: '#C9C5CE',
    violet: '#AE97FF', orange: '#FF9461', green: '#5BD08E', teal: '#5FD3DA',
  },
};

export function useTheme(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
}

export const radius = { sm: 10, md: 14, lg: 18, xl: 22 };
