import { theme, type ThemeConfig } from 'antd';
import type { AppLocale } from '@/shared/utils/date';

export type ThemeMode = 'light' | 'dark';

export function createAntdTheme(mode: ThemeMode, locale: AppLocale): ThemeConfig {
  const isDark = mode === 'dark';
  const isRtl = locale === 'fa';

  return {
    algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      colorPrimary: '#1677ff',
      borderRadius: 8,
      fontFamily: isRtl
        ? "system-ui, -apple-system, 'Segoe UI', Tahoma, Arial, sans-serif"
        : "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif",
      lineHeight: isRtl ? 1.7 : 1.5714,
    },
    components: {
      Layout: {
        headerPadding: '0 24px',
      },
    },
  };
}
