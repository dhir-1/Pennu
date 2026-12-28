import React, { createContext, useContext, useMemo } from 'react';
import { LIGHT_THEME, type ThemePalette } from './colors';
import { getActiveFestival, getNextFestival, resolveThemePalette, type FestivalInfo } from './festivals';
import { toLocalDateString } from '../utils/dates';
import type { ThemeMode } from '../types/models';

interface ThemeContextValue {
  theme: ThemePalette;
  mode: ThemeMode;
  isDark: boolean;
  /** Currently active festival palette (null if disabled or outside any festival window) */
  activeFestival: FestivalInfo | null;
  /** Today's scheduled festival regardless of toggle, so Settings can explain what's on */
  todayFestival: FestivalInfo | null;
  /** Next upcoming festival strictly after today */
  nextFestival: FestivalInfo;
}

const FALLBACK_NEXT = getNextFestival(toLocalDateString());

const ThemeContext = createContext<ThemeContextValue>({
  theme: LIGHT_THEME,
  mode: 'light',
  isDark: false,
  activeFestival: null,
  todayFestival: null,
  nextFestival: FALLBACK_NEXT,
});

export function ThemeProvider({
  mode,
  festivalEnabled = true,
  children,
}: {
  mode: ThemeMode;
  festivalEnabled?: boolean;
  children: React.ReactNode;
}) {
  const todayStr = toLocalDateString();
  const value = useMemo<ThemeContextValue>(() => {
    const todayFestival = getActiveFestival(todayStr);
    const activeFestival = festivalEnabled ? todayFestival : null;
    const nextFestival = getNextFestival(todayStr);
    return {
      theme: resolveThemePalette(mode, activeFestival),
      mode,
      isDark: mode === 'dark',
      activeFestival,
      todayFestival,
      nextFestival,
    };
  }, [mode, festivalEnabled, todayStr]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
