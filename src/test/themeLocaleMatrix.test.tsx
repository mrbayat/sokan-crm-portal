import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { i18n } from '@/app/config/i18n';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { useUiStore } from '@/shared/stores/uiStore';
import { renderWithProviders } from './renderWithProviders';

const matrix = [
  { locale: 'fa' as const, theme: 'light' as const },
  { locale: 'fa' as const, theme: 'dark' as const },
  { locale: 'en' as const, theme: 'light' as const },
  { locale: 'en' as const, theme: 'dark' as const },
];

describe('FA/EN × Light/Dark matrix', () => {
  it.each(matrix)('syncs document chrome for $locale + $theme', async ({ locale, theme }) => {
    useUiStore.getState().setThemeMode(theme);
    useUiStore.getState().setLanguage(locale);
    renderWithProviders(<LoginPage />, { locale, initialEntries: ['/login'] });

    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe(theme);
      expect(document.documentElement.style.colorScheme).toBe(theme);
      expect(document.documentElement.lang).toBe(locale);
      expect(document.documentElement.dir).toBe(locale === 'fa' ? 'rtl' : 'ltr');
      expect(document.documentElement.style.getPropertyValue('--app-bg-layout')).not.toBe('');
      expect(document.documentElement.style.getPropertyValue('--app-text-primary')).not.toBe('');
      expect(
        document.querySelector('meta[name="theme-color"]')?.getAttribute('content'),
      ).toBeTruthy();
    });

    expect(i18n.language.startsWith(locale)).toBe(true);
    expect(screen.getByRole('button', { name: /toggle theme|تغییر پوسته/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /switch language|تغییر زبان/i })).toBeInTheDocument();
    expect(await screen.findByRole('textbox')).toBeInTheDocument();
  });

  it('preserves form field values across theme and language changes', async () => {
    const user = userEvent.setup();
    useUiStore.getState().setThemeMode('light');
    useUiStore.getState().setLanguage('en');
    renderWithProviders(<LoginPage />, { locale: 'en', initialEntries: ['/login'] });

    const email = await screen.findByPlaceholderText('name@example.com');
    await user.type(email, 'keep@example.com');

    act(() => {
      useUiStore.getState().setThemeMode('dark');
      useUiStore.getState().setLanguage('fa');
    });

    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe('dark');
      expect(document.documentElement.lang).toBe('fa');
      expect(document.documentElement.dir).toBe('rtl');
    });

    expect(screen.getByDisplayValue('keep@example.com')).toBeInTheDocument();
    expect(i18n.language.startsWith('fa')).toBe(true);
  });
});
