import { DARK_THEME, LIGHT_THEME, type ThemePalette } from './colors';

export type FestivalId =
  | 'christmas'
  | 'new_year'
  | 'sankranti'
  | 'republic'
  | 'holi'
  | 'independence'
  | 'diwali';

export interface FestivalInfo {
  id: FestivalId;
  name: string;
  emoji: string;
  greeting: string;
  startDate: string;
  endDate: string;
  lightOverrides: Partial<ThemePalette>;
  darkOverrides: Partial<ThemePalette>;
  particleColors: string[];
  bannerBg: string;
  bannerTitleColor: string;
  bannerSubColor: string;
}

interface FestivalRule {
  id: FestivalId;
  name: string;
  emoji: string;
  greeting: string;
  lightOverrides: Partial<ThemePalette>;
  darkOverrides: Partial<ThemePalette>;
  particleColors: string[];
  bannerBg: string;
  bannerTitleColor: string;
  bannerSubColor: string;
  getWindow: (year: number) => Array<{ start: string; end: string }>;
}

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

// Movable lunar festival windows (precomputed offline, zero network)
const HOLI_DATES: Record<number, [number, number]> = {
  2025: [3, 14],
  2026: [3, 4],
  2027: [3, 22],
  2028: [3, 11],
  2029: [3, 1],
  2030: [3, 20],
};

const DIWALI_DATES: Record<number, [number, number]> = {
  2025: [10, 20],
  2026: [11, 8],
  2027: [10, 29],
  2028: [10, 17],
  2029: [11, 5],
  2030: [10, 26],
};

function offsetWindow(y: number, m: number, d: number, beforeDays: number, afterDays: number) {
  const startDt = new Date(y, m - 1, d - beforeDays);
  const endDt = new Date(y, m - 1, d + afterDays);
  return {
    start: ymd(startDt.getFullYear(), startDt.getMonth() + 1, startDt.getDate()),
    end: ymd(endDt.getFullYear(), endDt.getMonth() + 1, endDt.getDate()),
  };
}

export const FESTIVAL_RULES: FestivalRule[] = [
  {
    id: 'christmas',
    name: 'Christmas',
    emoji: '🎄',
    greeting: 'Merry Christmas! Warm & cozy vibes.',
    bannerBg: '#2B5B3F',
    bannerTitleColor: '#FFFDF7',
    bannerSubColor: '#DCECE0',
    lightOverrides: {
      bg: '#F4EFE9',
      bgDot: '#DFD2C8',
      surface: '#FFFCF9',
      surface2: '#ECE3DB',
      yellow: '#E8C56E',
      orange: '#C94A3E', // berry red
      mint: '#6EA37B',   // pine green
      blue: '#B9D3E6',   // winter frost
      danger: '#B84237',
      positive: '#276B42',
    },
    darkOverrides: {
      bg: '#161C18',
      bgDot: '#232F27',
      surface: '#1F2822',
      surface2: '#28342C',
      yellow: '#E5C36A',
      orange: '#D86A5A',
      mint: '#7CB08A',
      blue: '#8FB5D1',
    },
    particleColors: ['#FFFFFF', '#C94A3E', '#6EA37B', '#E8C56E'],
    getWindow: (y) => [{ start: ymd(y, 12, 15), end: ymd(y, 12, 30) }],
  },
  {
    id: 'new_year',
    name: 'New Year',
    emoji: '✨',
    greeting: 'Happy New Year! Fresh page ahead.',
    bannerBg: '#1E2746',
    bannerTitleColor: '#F7D86A',
    bannerSubColor: '#CBD5F0',
    lightOverrides: {
      bg: '#F2F4F8',
      bgDot: '#D6DCEB',
      surface: '#FFFFFF',
      surface2: '#E7ECF5',
      yellow: '#F2C94C', // champagne gold
      orange: '#5B7FD9', // royal midnight accent
      mint: '#7FC7C2',   // cool mint fizz
      blue: '#9BB9F2',   // frost starlight
      danger: '#C95A5A',
      positive: '#25706B',
    },
    darkOverrides: {
      bg: '#111524',
      bgDot: '#212842',
      surface: '#192036',
      surface2: '#232B47',
      yellow: '#F7D86A',
      orange: '#7A9BF2',
      mint: '#7FC7C2',
      blue: '#9BB9F2',
    },
    particleColors: ['#F2C94C', '#7EA8F8', '#FFFFFF', '#7FC7C2'],
    getWindow: (y) => [
      { start: ymd(y, 12, 31), end: ymd(y + 1, 1, 3) },
      { start: ymd(y - 1, 12, 31), end: ymd(y, 1, 3) },
    ],
  },
  {
    id: 'sankranti',
    name: 'Makar Sankranti',
    emoji: '🪁',
    greeting: 'Happy Sankranti! Clear sunny skies ahead.',
    bannerBg: '#2B7BB9',
    bannerTitleColor: '#FFFDF7',
    bannerSubColor: '#DDF0FC',
    lightOverrides: {
      bg: '#EEF6FC',
      bgDot: '#CDE2F2',
      surface: '#FFFDF8',
      surface2: '#E2EFF8',
      yellow: '#F7CF45', // bright sunshine
      orange: '#F28E2C', // kite saffron
      mint: '#74C7B8',   // breeze aqua
      blue: '#7BBCEB',   // open sky
      danger: '#D95D4D',
      positive: '#257A6D',
    },
    darkOverrides: {
      bg: '#121B24',
      bgDot: '#20303E',
      surface: '#1A2734',
      surface2: '#233344',
      yellow: '#F7CF45',
      orange: '#F28E2C',
      mint: '#74C7B8',
      blue: '#7BBCEB',
    },
    particleColors: ['#F7CF45', '#F28E2C', '#E8635A', '#7BBCEB'],
    getWindow: (y) => [{ start: ymd(y, 1, 12), end: ymd(y, 1, 16) }],
  },
  {
    id: 'republic',
    name: 'Republic Day',
    emoji: '🇮🇳',
    greeting: 'Happy Republic Day! Proud & calm.',
    bannerBg: '#FFFDF7',
    bannerTitleColor: '#1F3B82',
    bannerSubColor: '#4F5666',
    lightOverrides: {
      bg: '#F7F5F0',
      bgDot: '#DFD9CB',
      surface: '#FFFFFF',
      surface2: '#EEEAE0',
      yellow: '#1F3B82', // Ashoka navy (handled cleanly with light ink below!)
      orange: '#E67E22', // saffron
      mint: '#2E854A',   // India green
      blue: '#8BA6D9',   // sky navy tint
      danger: '#C94E40',
      positive: '#1E6B38',
      accentInk: '#171717',
    },
    darkOverrides: {
      bg: '#151820',
      bgDot: '#242936',
      surface: '#1E222E',
      surface2: '#282D3B',
      yellow: '#E8C56E',
      orange: '#ED8E39',
      mint: '#4FA86C',
      blue: '#7C9CE0',
    },
    particleColors: ['#E67E22', '#FFFFFF', '#2E854A', '#1F3B82'],
    getWindow: (y) => [{ start: ymd(y, 1, 24), end: ymd(y, 1, 27) }],
  },
  {
    id: 'holi',
    name: 'Holi',
    emoji: '🎨',
    greeting: 'Happy Holi! Splash of joyful color.',
    bannerBg: '#C94B8C',
    bannerTitleColor: '#FFFDF7',
    bannerSubColor: '#FFE5F2',
    lightOverrides: {
      bg: '#FBF3F8',
      bgDot: '#EDD4E4',
      surface: '#FFFFFF',
      surface2: '#F3E4EE',
      yellow: '#F7CA44', // marigold yellow
      orange: '#E96A98', // gulal pink
      mint: '#4FC4AE',   // aqua teal
      blue: '#7BB6F0',   // vibrant sky
      danger: '#D44A64',
      positive: '#1E826F',
    },
    darkOverrides: {
      bg: '#1F151E',
      bgDot: '#332231',
      surface: '#2A1D28',
      surface2: '#362634',
      yellow: '#F7CA44',
      orange: '#EE78A4',
      mint: '#5ECDB8',
      blue: '#84BCF2',
    },
    particleColors: ['#E96A98', '#F7CA44', '#4FC4AE', '#7BB6F0', '#9B72CF'],
    getWindow: (y) => {
      const [m, d] = HOLI_DATES[y] ?? [3, 14];
      return [offsetWindow(y, m, d, 2, 2)];
    },
  },
  {
    id: 'independence',
    name: 'Independence Day',
    emoji: '🇮🇳',
    greeting: 'Happy Independence Day!',
    bannerBg: '#1D6B3B',
    bannerTitleColor: '#FFFDF7',
    bannerSubColor: '#DDF2E4',
    lightOverrides: {
      bg: '#F4F7F3',
      bgDot: '#D2E0D0',
      surface: '#FFFFFF',
      surface2: '#E5EDE3',
      yellow: '#E89B42', // warm saffron-gold
      orange: '#E67E22', // saffron
      mint: '#66B27E',   // crisp green
      blue: '#7FA1D9',   // navy sky
      danger: '#C94E40',
      positive: '#1D6B3B',
    },
    darkOverrides: {
      bg: '#141B16',
      bgDot: '#233027',
      surface: '#1C261F',
      surface2: '#26332A',
      yellow: '#F0B65B',
      orange: '#E68C35',
      mint: '#70BA86',
      blue: '#84A4D8',
    },
    particleColors: ['#E67E22', '#FFFFFF', '#2E854A'],
    getWindow: (y) => [{ start: ymd(y, 8, 13), end: ymd(y, 8, 16) }],
  },
  {
    id: 'diwali',
    name: 'Diwali',
    emoji: '🪔',
    greeting: 'Happy Diwali! Bright, warm & joyful.',
    bannerBg: '#3B204A',
    bannerTitleColor: '#FFD65A',
    bannerSubColor: '#EBDCF5',
    lightOverrides: {
      bg: '#F8EFE3',
      bgDot: '#E8D3B8',
      surface: '#FFFBF3',
      surface2: '#F2E4D1',
      yellow: '#F7C948', // glowing diya gold
      orange: '#E06E3B', // terracotta marigold
      mint: '#B89BD4',   // festive lavender-plum
      blue: '#E3B06B',   // warm brass
      danger: '#C4454B',
      positive: '#6B4882',
    },
    darkOverrides: {
      bg: '#1B1122',
      bgDot: '#2F1D3B',
      surface: '#261830',
      surface2: '#332040',
      yellow: '#FFD65A',
      orange: '#EB7D47',
      mint: '#B89BD4',
      blue: '#E3B06B',
    },
    particleColors: ['#FFD65A', '#F2992E', '#E96A98', '#FFF2B2'],
    getWindow: (y) => {
      const [m, d] = DIWALI_DATES[y] ?? [11, 1];
      return [offsetWindow(y, m, d, 3, 3)];
    },
  },
];

function toInfo(rule: FestivalRule, start: string, end: string): FestivalInfo {
  return {
    id: rule.id,
    name: rule.name,
    emoji: rule.emoji,
    greeting: rule.greeting,
    startDate: start,
    endDate: end,
    lightOverrides: rule.lightOverrides,
    darkOverrides: rule.darkOverrides,
    particleColors: rule.particleColors,
    bannerBg: rule.bannerBg,
    bannerTitleColor: rule.bannerTitleColor,
    bannerSubColor: rule.bannerSubColor,
  };
}

/** Returns the active festival for a local YYYY-MM-DD date string, or null if none is active. */
export function getActiveFestival(dateStr: string): FestivalInfo | null {
  const year = Number(dateStr.slice(0, 4)) || new Date().getFullYear();
  for (const rule of FESTIVAL_RULES) {
    for (const w of rule.getWindow(year)) {
      if (dateStr >= w.start && dateStr <= w.end) {
        return toInfo(rule, w.start, w.end);
      }
    }
  }
  return null;
}

/** Returns the next upcoming festival strictly starting after the given YYYY-MM-DD date. */
export function getNextFestival(dateStr: string): FestivalInfo {
  const year = Number(dateStr.slice(0, 4)) || new Date().getFullYear();
  let best: FestivalInfo | null = null;
  for (const y of [year, year + 1]) {
    for (const rule of FESTIVAL_RULES) {
      for (const w of rule.getWindow(y)) {
        if (w.start > dateStr && (!best || w.start < best.startDate)) {
          best = toInfo(rule, w.start, w.end);
        }
      }
    }
  }
  return best ?? getActiveFestival(ymd(year + 1, 1, 1))!;
}

/** Resolves the effective ThemePalette given light/dark mode and optional active festival. */
export function resolveThemePalette(
  mode: 'light' | 'dark',
  festival: FestivalInfo | null
): ThemePalette {
  const base = mode === 'dark' ? DARK_THEME : LIGHT_THEME;
  if (!festival) return base;
  return {
    ...base,
    ...(mode === 'dark' ? festival.darkOverrides : festival.lightOverrides),
  };
}

export function formatShortFestivalDate(dateStr: string): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const m = Number(dateStr.slice(5, 7)) - 1;
  const d = Number(dateStr.slice(8, 10));
  return `${months[m] ?? ''} ${d}`;
}
