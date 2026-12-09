import { useSyncExternalStore } from 'react';
import { useUiStore, type ThemeMode } from '@/shared/stores/uiStore';

export type ResolvedTheme = 'light' | 'dark';

export function resolveThemeMode(themeMode: ThemeMode, prefersDark: boolean): ResolvedTheme {
  if (themeMode === 'system') {
    return prefersDark ? 'dark' : 'light';
  }
  return themeMode;
}

function subscribePrefersDark(onStoreChange: () => void): () => void {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  media.addEventListener('change', onStoreChange);
  return () => media.removeEventListener('change', onStoreChange);
}

function getPrefersDark(): boolean {
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function getServerPrefersDark(): boolean {
  return false;
}

export function useResolvedTheme(): ResolvedTheme {
  const themeMode = useUiStore((state) => state.themeMode);
  const prefersDark = useSyncExternalStore(
    subscribePrefersDark,
    getPrefersDark,
    getServerPrefersDark,
  );
  return resolveThemeMode(themeMode, prefersDark);
}
