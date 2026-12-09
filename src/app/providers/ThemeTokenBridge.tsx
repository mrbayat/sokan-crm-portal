import { theme as antdTheme } from 'antd';
import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { applyAppDocumentChrome } from '@/app/theme/applyAppDocumentChrome';
import { useResolvedTheme } from '@/shared/hooks/useResolvedTheme';
import { useUiStore } from '@/shared/stores/uiStore';

interface ThemeTokenBridgeProps {
  children: ReactNode;
}

export function ThemeTokenBridge({ children }: ThemeTokenBridgeProps) {
  const { token } = antdTheme.useToken();
  const { i18n } = useTranslation('common');
  const resolvedTheme = useResolvedTheme();
  const language = useUiStore((state) => state.language);

  useEffect(() => {
    if (!i18n.language.startsWith(language)) {
      void i18n.changeLanguage(language);
    }
  }, [i18n, language]);

  useEffect(() => {
    applyAppDocumentChrome(token, resolvedTheme, language);
  }, [token, resolvedTheme, language]);

  return children;
}
