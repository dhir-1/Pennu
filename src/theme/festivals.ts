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
  /** Inclusive YYYY-MM-DD start and end dates for the resolved year */
  startDate: string;
  endDate: string;
  lightOverrides: Partial<ThemePalette>;
  darkOverrides: Partial<ThemePalette>;
  /** Tiny accent dots shown subtly in the Home top banner */
  particleColors: string[];
}

interface FestivalRule {
  id: FestivalId;
  name: string;
  emoji: string;
  greeting: string;
  lightOverrides: Partial<ThemePalette>;
  darkOverrides: Partial<ThemePalette>;
  particleColors: string[];
  getWindow: (year: number) => Array<{ start: string; end: string }>;
}

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

// Movable lunar festival windows (precomputed offline, no server needed)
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
    lightOverrides: {
      bg: '#F4EFE9',
      bgDot: '#DFD2C8',
      surface: '#FFFCF9',
      surface2: '#ECE3DB',
      yellow: '#E8C56E',
      orange: '#C95A4B', // festive berry red
      mint: '#7FB08B',   // cozy pine green
      blue: '#B9D3E6',   // winter frost blue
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
    particleColors: ['#FFFFFF', '#C95A4B', '#7FB08B', '#E8C56E'],
    getWindow: (y) => [{ start: ymd(y, 12, 15), end: ymd(y, 12, 30) }],
  },
  {
    id: 'new_year',
    name: 'New Year',
    emoji: '✨',
    greeting: 'Happy New Year! Fresh page ahead.',
    lightOverrides: {
      bg: '#F4F2EA',
      bgDot: '#DED9C5',
      yellow: '#F2CE5B',
      orange: '#E89B4E',
      mint: '#A6D1C2',
      blue: '#8FB3DE',
    },
    darkOverrides: {
      bg: '#151822',
      bgDot: '#24293A',
      surface: '#1E2230',
      surface2: '#272C3D',
      yellow: '#F0CC59',
      blue: '#8EB4E0',
    },
    particleColors: ['#F2CE5B', '#8FB3DE', '#A6D1C2', '#FFFFFF'],
    // Dec 31 of y through Jan 3 of y+1
    getWindow: (y) => [
      { start: ymd(y, 12, 31), end: ymd(y + 1, 1, 3) },
      { start: ymd(y - 1, 12, 31), end: ymd(y, 1, 3) },
    ],
  },
  {
    id: 'sankranti',
    name: 'Makar Sankranti',
    emoji: '🪁',
    greeting: 'Happy Sankranti! Sunny skies ahead.',
    lightOverrides: {
      bg: '#F7F2E4',
      bgDot: '#E3D7B8',
      yellow: '#F7CF52',
      orange: '#F2913D',
      blue: '#8CC0EA',
      mint: '#A8D6B5',
    },
    darkOverrides: {
      bg: '#191914',
      bgDot: '#2A281E',
      yellow: '#F0C84D',
      orange: '#E88B38',
      blue: '#82B6E0',
    },
    particleColors: ['#F7CF52', '#8CC0EA', '#F2913D'],
    getWindow: (y) => [{ start: ymd(y, 1, 12), end: ymd(y, 1, 16) }],
  },
  {
    id: 'republic',
    name: 'Republic Day',
    emoji: '🇮🇳',
    greeting: 'Happy Republic Day!',
    lightOverrides: {
      bg: '#F6F3EC',
      bgDot: '#DFD9CB',
      orange: '#EB8F3E',
      mint: '#7DB88E',
      blue: '#89A8D8',
      yellow: '#F0D270',
    },
    darkOverrides: {
      bg: '#18191B',
      bgDot: '#272A2E',
      orange: '#E58A3A',
      mint: '#78B088',
      blue: '#85A4D4',
    },
    particleColors: ['#EB8F3E', '#FFFFFF', '#7DB88E'],
    getWindow: (y) => [{ start: ymd(y, 1, 24), end: ymd(y, 1, 27) }],
  },
  {
    id: 'holi',
    name: 'Holi',
    emoji: '🎨',
    greeting: 'Happy Holi! Colorful days ahead.',
    lightOverrides: {
      bg: '#F8F2F4',
      bgDot: '#E6D6DD',
      yellow: '#F7D252',
      orange: '#EE7F8C',
      mint: '#8CD4B5',
      blue: '#98C1EC',
    },
    darkOverrides: {
      bg: '#1B161A',
      bgDot: '#2D242B',
      orange: '#E67B88',
      mint: '#84C9AB',
      blue: '#90B9E4',
    },
    particleColors: ['#EE7F8C', '#F7D252', '#8CD4B5', '#98C1EC'],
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
    lightOverrides: {
      bg: '#F6F3EC',
      bgDot: '#DFD9CB',
      orange: '#EB8F3E',
      mint: '#7DB88E',
      blue: '#89A8D8',
      yellow: '#F0D270',
    },
    darkOverrides: {
      bg: '#18191B',
      bgDot: '#272A2E',
      orange: '#E58A3A',
      mint: '#78B088',
      blue: '#85A4D4',
    },
    particleColors: ['#EB8F3E', '#FFFFFF', '#7DB88E'],
    getWindow: (y) => [{ start: ymd(y, 8, 13), end: ymd(y, 8, 16) }],
  },
  {
    id: 'diwali',
    name: 'Diwali',
    emoji: '🪔',
    greeting: 'Happy Diwali! Bright & calm days.',
    lightOverrides: {
      bg: '#F7EFE3',
      bgDot: '#E3D3BA',
      surface: '#FFFBF2',
      yellow: '#F7C948',
      orange: '#E87F3A',
      mint: '#B8C99A',
      blue: '#B9AEDD',
    },
    darkOverrides: {
      bg: '#1A151B',
      bgDot: '#2D242E',
      surface: '#241E26',
      surface2: '#302733',
      yellow: '#F2C544',
      orange: '#E07A38',
      blue: '#B4A8DB',
    },
    particleColors: ['#F7C948', '#E87F3A', '#FFF2B2'],
    getWindow: (y) => {
      const [m, d] = DIWALI_DATES[y] ?? [11, 1];
      return [offsetWindow(y, m, d, 3, 3)];
    },
  },
];

/** Returns the active festival for a local YYYY-MM-DD date string, or null if none is active. */
export function getActiveFestival(dateStr: string): FestivalInfo | null {
  const year = Number(dateStr.slice(0, 4)) || new Date().getFullYear();
  for (const rule of FESTIVAL_RULES) {
    for (const w of rule.getWindow(year)) {
      if (dateStr >= w.start && dateStr <= w.end) {
        return {
          id: rule.id,
          name: rule.name,
          emoji: rule.emoji,
          greeting: rule.greeting,
          startDate: w.start,
          endDate: w.end,
          lightOverrides: rule.lightOverrides,
          darkOverrides: rule.darkOverrides,
          particleColors: rule.particleColors,
        };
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
        if (w.start > dateStr) {
          if (!best || w.start < best.startDate) {
            best = {
              id: rule.id,
              name: rule.name,
              emoji: rule.emoji,
              greeting: rule.greeting,
              startDate: w.start,
              endDate: w.end,
              lightOverrides: rule.lightOverrides,
              darkOverrides: rule.darkOverrides,
              particleColors: rule.particleColors,
            };
          }
        }
      }
    }
  }
  // Safe fallback (New Year is always defined for year+1)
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
