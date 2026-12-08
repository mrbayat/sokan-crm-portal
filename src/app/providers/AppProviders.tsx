import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { App as AntdApp, ConfigProvider } from 'antd';
import enUS from 'antd/locale/en_US';
import faIR from 'antd/locale/fa_IR';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { env } from '@/app/config/env';
import { i18n, normalizeLocale } from '@/app/config/i18n';
import { createAntdTheme, type ThemeMode } from '@/app/theme/themeConfig';
import { configureHttpClient } from '@/shared/api/httpClient';
import { AppErrorBoundary } from '@/shared/components/AppErrorBoundary';
import { PwaUpdatePrompt } from './PwaUpdatePrompt';
import { createAppQueryClient, purgeClientCaches } from './queryClient';
import { ThemeContext } from './ThemeContext';

interface InnerProvidersProps {
  children: ReactNode;
  queryClient: QueryClient;
  showDevtools?: boolean | undefined;
  enablePwaPrompt?: boolean | undefined;
}

function InnerProviders({
  children,
  queryClient,
  showDevtools = import.meta.env.DEV,
  enablePwaPrompt = true,
}: InnerProvidersProps) {
  const { i18n: activeI18n } = useTranslation('common');
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');

  const locale = normalizeLocale(activeI18n.language);
  const isRtl = locale === 'fa';
  const antdTheme = useMemo(() => createAntdTheme(themeMode, locale), [themeMode, locale]);

  const toggleTheme = useCallback(() => {
    setThemeMode((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const themeContextValue = useMemo(
    () => ({ mode: themeMode, toggleTheme }),
    [themeMode, toggleTheme],
  );

  useEffect(() => {
    configureHttpClient({
      baseUrl: env.VITE_API_BASE_URL,
      onUnauthorized: () => {
        void purgeClientCaches(queryClient).then(() => {
          if (window.location.pathname !== '/login') {
            window.location.assign('/login');
          }
        });
      },
    });
  }, [queryClient]);

  return (
    <ThemeContext value={themeContextValue}>
      <QueryClientProvider client={queryClient}>
        <ConfigProvider
          theme={antdTheme}
          direction={isRtl ? 'rtl' : 'ltr'}
          locale={isRtl ? faIR : enUS}
        >
          <AntdApp>
            {enablePwaPrompt ? <PwaUpdatePrompt /> : null}
            {children}
          </AntdApp>
        </ConfigProvider>
        {showDevtools ? <ReactQueryDevtools initialIsOpen={false} /> : null}
      </QueryClientProvider>
    </ThemeContext>
  );
}

interface AppProvidersProps {
  children: ReactNode;
  queryClient?: QueryClient | undefined;
  showDevtools?: boolean | undefined;
  enablePwaPrompt?: boolean | undefined;
}

export function AppProviders({
  children,
  queryClient: externalQueryClient,
  showDevtools,
  enablePwaPrompt,
}: AppProvidersProps) {
  const [internalQueryClient] = useState(() => externalQueryClient ?? createAppQueryClient());

  return (
    <AppErrorBoundary>
      <I18nextProvider i18n={i18n}>
        <InnerProviders
          queryClient={internalQueryClient}
          showDevtools={showDevtools}
          enablePwaPrompt={enablePwaPrompt}
        >
          {children}
        </InnerProviders>
      </I18nextProvider>
    </AppErrorBoundary>
  );
}
