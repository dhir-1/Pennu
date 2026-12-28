import React, { createContext, useContext, useMemo } from 'react';
import { DARK_THEME, LIGHT_THEME, type ThemePalette } from './colors';
import type { ThemeMode } from '../types/models';

interface ThemeContextValue {
  theme: ThemePalette;
  mode: ThemeMode;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: LIGHT_THEME,
  mode: 'light',
  isDark: false,
});

export function ThemeProvider({ mode, children }: { mode: ThemeMode; children: React.ReactNode }) {
  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: mode === 'dark' ? DARK_THEME : LIGHT_THEME,
      mode,
      isDark: mode === 'dark',
    }),
    [mode]
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
