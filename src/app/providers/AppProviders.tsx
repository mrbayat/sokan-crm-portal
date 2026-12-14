import { StyleProvider } from '@ant-design/cssinjs';
import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { App as AntdApp, ConfigProvider } from 'antd';
import enUS from 'antd/locale/en_US';
import faIR from 'antd/locale/fa_IR';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { env } from '@/app/config/env';
import { i18n } from '@/app/config/i18n';
import { getAntdTheme } from '@/app/theme/antd-theme';
import { configureHttpClient } from '@/shared/api/httpClient';
import { AppErrorBoundary } from '@/shared/components/AppErrorBoundary';
import { useResolvedTheme } from '@/shared/hooks/useResolvedTheme';
import { useUiStore } from '@/shared/stores/uiStore';
import { PwaUpdatePrompt } from './PwaUpdatePrompt';
import { createAppQueryClient, purgeClientCaches } from './queryClient';
import { ThemeTokenBridge } from './ThemeTokenBridge';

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
  enablePwaPrompt = import.meta.env.VITE_ENABLE_MOCKS !== 'true',
}: InnerProvidersProps) {
  const resolvedTheme = useResolvedTheme();
  const language = useUiStore((state) => state.language);
  const isDark = resolvedTheme === 'dark';
  const isRtl = language === 'fa';
  const antdTheme = useMemo(() => getAntdTheme(isDark, language), [isDark, language]);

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
    <StyleProvider layer>
      <QueryClientProvider client={queryClient}>
        <ConfigProvider
          theme={antdTheme}
          direction={isRtl ? 'rtl' : 'ltr'}
          locale={isRtl ? faIR : enUS}
        >
          <AntdApp>
            <ThemeTokenBridge>
              {enablePwaPrompt ? <PwaUpdatePrompt /> : null}
              {children}
            </ThemeTokenBridge>
          </AntdApp>
        </ConfigProvider>
        {showDevtools ? <ReactQueryDevtools initialIsOpen={false} /> : null}
      </QueryClientProvider>
    </StyleProvider>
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
