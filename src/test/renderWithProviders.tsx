import { QueryClient } from '@tanstack/react-query';
import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { i18n } from '@/app/config/i18n';
import { AppProviders } from '@/app/providers/AppProviders';
import { useUiStore } from '@/shared/stores/uiStore';

interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  initialEntries?: string[] | undefined;
  locale?: 'fa' | 'en' | undefined;
}

export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

export function renderWithProviders(
  ui: ReactElement,
  { initialEntries = ['/'], locale = 'fa', ...renderOptions }: CustomRenderOptions = {},
) {
  useUiStore.getState().setLanguage(locale);
  void i18n.changeLanguage(locale);
  const queryClient = createTestQueryClient();

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter initialEntries={initialEntries}>
        <AppProviders queryClient={queryClient} showDevtools={false} enablePwaPrompt={false}>
          {children}
        </AppProviders>
      </MemoryRouter>
    );
  }

  return {
    queryClient,
    ...render(ui, { wrapper: Wrapper, ...renderOptions }),
  };
}
