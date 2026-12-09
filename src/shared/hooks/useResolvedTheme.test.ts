import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useUiStore } from '@/shared/stores/uiStore';
import { resolveThemeMode, useResolvedTheme } from './useResolvedTheme';

describe('resolveThemeMode', () => {
  it('resolves light and dark directly', () => {
    expect(resolveThemeMode('light', true)).toBe('light');
    expect(resolveThemeMode('dark', false)).toBe('dark');
  });

  it('resolves system from prefers-color-scheme', () => {
    expect(resolveThemeMode('system', true)).toBe('dark');
    expect(resolveThemeMode('system', false)).toBe('light');
  });
});

describe('useResolvedTheme', () => {
  beforeEach(() => {
    useUiStore.getState().reset();
    localStorage.removeItem('app-ui-prefs');
  });

  it('tracks explicit themeMode', () => {
    const { result, rerender } = renderHook(() => useResolvedTheme());
    expect(result.current).toBe('light');

    act(() => {
      useUiStore.getState().setThemeMode('dark');
    });
    rerender();
    expect(result.current).toBe('dark');
  });

  it('listens to matchMedia while themeMode is system', () => {
    let matches = false;
    const listeners = new Set<() => void>();
    vi.mocked(window.matchMedia).mockImplementation((query: string) => ({
      get matches() {
        return matches;
      },
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn((_type: string, listener: EventListenerOrEventListenerObject) => {
        listeners.add(listener as () => void);
      }),
      removeEventListener: vi.fn((_type: string, listener: EventListenerOrEventListenerObject) => {
        listeners.delete(listener as () => void);
      }),
      dispatchEvent: vi.fn(),
    }));

    act(() => {
      useUiStore.getState().setThemeMode('system');
    });

    const { result, unmount } = renderHook(() => useResolvedTheme());
    expect(result.current).toBe('light');

    act(() => {
      matches = true;
      listeners.forEach((listener) => {
        listener();
      });
    });
    expect(result.current).toBe('dark');

    unmount();
    expect(listeners.size).toBe(0);
  });
});
