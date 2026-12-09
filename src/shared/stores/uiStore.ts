import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark' | 'system';
export type AppLanguage = 'fa' | 'en';

const THEME_CYCLE: readonly ThemeMode[] = ['light', 'dark', 'system'];

const UI_DEFAULTS = {
  language: 'fa' as AppLanguage,
  themeMode: 'light' as ThemeMode,
  sidebarCollapsed: false,
  mobileDrawerOpen: false,
};

export interface UiPersistedState {
  language: AppLanguage;
  themeMode: ThemeMode;
  sidebarCollapsed: boolean;
}

export interface UiState extends UiPersistedState {
  mobileDrawerOpen: boolean;
  setLanguage: (language: AppLanguage) => void;
  toggleLanguage: () => void;
  setThemeMode: (mode: ThemeMode) => void;
  cycleThemeMode: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;
  setMobileDrawerOpen: (open: boolean) => void;
  resetTransientUi: () => void;
  reset: () => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      ...UI_DEFAULTS,
      setLanguage: (language) => set({ language }),
      toggleLanguage: () => set((state) => ({ language: state.language === 'fa' ? 'en' : 'fa' })),
      setThemeMode: (themeMode) => set({ themeMode }),
      cycleThemeMode: () => {
        const current = get().themeMode;
        const index = THEME_CYCLE.indexOf(current);
        const next = THEME_CYCLE[(index + 1) % THEME_CYCLE.length] ?? 'light';
        set({ themeMode: next });
      },
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebarCollapsed: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setMobileDrawerOpen: (mobileDrawerOpen) => set({ mobileDrawerOpen }),
      resetTransientUi: () => set({ mobileDrawerOpen: false }),
      reset: () => set({ ...UI_DEFAULTS }),
    }),
    {
      name: 'app-ui-prefs',
      version: 2,
      partialize: (state): UiPersistedState => ({
        language: state.language,
        themeMode: state.themeMode,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
      migrate: (persistedState): UiPersistedState => {
        const state = (persistedState ?? {}) as Partial<UiPersistedState>;
        return {
          language: state.language === 'en' || state.language === 'fa' ? state.language : 'fa',
          themeMode:
            state.themeMode === 'light' ||
            state.themeMode === 'dark' ||
            state.themeMode === 'system'
              ? state.themeMode
              : 'light',
          sidebarCollapsed: Boolean(state.sidebarCollapsed),
        };
      },
    },
  ),
);
