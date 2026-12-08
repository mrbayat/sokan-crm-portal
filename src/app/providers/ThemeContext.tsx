import { createContext, use } from 'react';
import type { ThemeMode } from '@/app/theme/themeConfig';

export interface ThemeContextValue {
  mode: ThemeMode;
  toggleTheme: () => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useThemeMode(): ThemeContextValue {
  const ctx = use(ThemeContext);
  if (!ctx) {
    throw new Error('useThemeMode must be used within AppProviders');
  }
  return ctx;
}
