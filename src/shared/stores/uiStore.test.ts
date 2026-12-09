import { beforeEach, describe, expect, it } from 'vitest';
import { useUiStore } from './uiStore';

function readPersistedPrefs(): {
  state?: {
    language?: string;
    themeMode?: string;
    sidebarCollapsed?: boolean;
    mobileDrawerOpen?: boolean;
  };
  version?: number;
} | null {
  const raw = localStorage.getItem('app-ui-prefs');
  if (!raw) {
    return null;
  }
  return JSON.parse(raw) as {
    state?: {
      language?: string;
      themeMode?: string;
      sidebarCollapsed?: boolean;
      mobileDrawerOpen?: boolean;
    };
    version?: number;
  };
}

describe('useUiStore', () => {
  beforeEach(() => {
    useUiStore.getState().reset();
    localStorage.removeItem('app-ui-prefs');
  });

  it('starts with fa language, light theme and closed transient UI', () => {
    const state = useUiStore.getState();
    expect(state.language).toBe('fa');
    expect(state.themeMode).toBe('light');
    expect(state.sidebarCollapsed).toBe(false);
    expect(state.mobileDrawerOpen).toBe(false);
  });

  it('toggles language between fa and en', () => {
    useUiStore.getState().toggleLanguage();
    expect(useUiStore.getState().language).toBe('en');
    useUiStore.getState().toggleLanguage();
    expect(useUiStore.getState().language).toBe('fa');
  });

  it('cycles themeMode light → dark → system → light', () => {
    const { cycleThemeMode } = useUiStore.getState();
    cycleThemeMode();
    expect(useUiStore.getState().themeMode).toBe('dark');
    cycleThemeMode();
    expect(useUiStore.getState().themeMode).toBe('system');
    cycleThemeMode();
    expect(useUiStore.getState().themeMode).toBe('light');
  });

  it('partializes language, themeMode and sidebarCollapsed only', () => {
    useUiStore.getState().setLanguage('en');
    useUiStore.getState().setThemeMode('dark');
    useUiStore.getState().setSidebarCollapsed(true);
    useUiStore.getState().setMobileDrawerOpen(true);

    const persisted = readPersistedPrefs();
    expect(persisted?.version).toBe(2);
    expect(persisted?.state).toEqual({
      language: 'en',
      themeMode: 'dark',
      sidebarCollapsed: true,
    });
    expect(persisted?.state).not.toHaveProperty('mobileDrawerOpen');
    expect(useUiStore.getState().mobileDrawerOpen).toBe(true);
  });

  it('resetTransientUi clears drawer without touching prefs', () => {
    useUiStore.getState().setLanguage('en');
    useUiStore.getState().setThemeMode('system');
    useUiStore.getState().setSidebarCollapsed(true);
    useUiStore.getState().setMobileDrawerOpen(true);

    useUiStore.getState().resetTransientUi();

    expect(useUiStore.getState().mobileDrawerOpen).toBe(false);
    expect(useUiStore.getState().language).toBe('en');
    expect(useUiStore.getState().themeMode).toBe('system');
    expect(useUiStore.getState().sidebarCollapsed).toBe(true);
  });

  it('reset restores defaults', () => {
    useUiStore.getState().setLanguage('en');
    useUiStore.getState().setThemeMode('dark');
    useUiStore.getState().setSidebarCollapsed(true);
    useUiStore.getState().setMobileDrawerOpen(true);

    useUiStore.getState().reset();

    expect(useUiStore.getState()).toMatchObject({
      language: 'fa',
      themeMode: 'light',
      sidebarCollapsed: false,
      mobileDrawerOpen: false,
    });
  });
});
