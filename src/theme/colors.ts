export interface ThemePalette {
  mode: 'light' | 'dark';
  bg: string;
  bgDot: string;
  surface: string;
  surface2: string;
  ink: string;
  border: string;
  shadow: string;
  muted: string;
  yellow: string;
  orange: string;
  mint: string;
  blue: string;
  danger: string;
  positive: string;
  accentInk: string; // ink drawn on top of yellow/mint/orange/blue accents
  navBg: string;
  cardScrim: string;
}

export const LIGHT_THEME: ThemePalette = {
  mode: 'light',
  bg: '#F6F1E7',
  bgDot: '#DFD7C8',
  surface: '#FFFDF7',
  surface2: '#F0E9DC',
  ink: '#171717',
  border: '#171717',
  shadow: '#171717',
  muted: '#6F6A61',
  yellow: '#F4D35E',
  orange: '#F29E4C',
  mint: '#B8D8C0',
  blue: '#A9C7E8',
  danger: '#D96C5F',
  positive: '#2E7A4D',
  accentInk: '#171717',
  navBg: '#FFFDF7',
  cardScrim: 'rgba(23, 23, 23, 0.42)',
};

export const DARK_THEME: ThemePalette = {
  mode: 'dark',
  bg: '#1B1916',
  bgDot: '#2D2A24',
  surface: '#25221E',
  surface2: '#302C26',
  ink: '#F2ECE0',
  border: '#E8E1D2',
  shadow: '#0A0907',
  muted: '#A79F91',
  yellow: '#E5C24A',
  orange: '#E38F3E',
  mint: '#8EB899',
  blue: '#86AED9',
  danger: '#E07A6E',
  positive: '#9ED1AA',
  accentInk: '#171717',
  navBg: '#221F1B',
  cardScrim: 'rgba(0, 0, 0, 0.62)',
};

export const EVENT_COLORS = {
  birthday: '#F4D35E',
  appointment: '#A9C7E8',
  event: '#B8D8C0',
  deadline: '#F29E4C',
  task: '#D9D0C1',
  reminder: '#A9C7E8',
} as const;

export const EVENT_ICONS = {
  birthday: 'gift',
  appointment: 'calendar',
  event: 'sparkles',
  deadline: 'alert-circle',
  task: 'checkbox',
  reminder: 'notifications',
} as const;
