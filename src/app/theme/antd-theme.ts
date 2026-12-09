import { theme, type ThemeConfig } from 'antd';

export type AppLanguage = 'fa' | 'en';

export function getAntdTheme(isDark: boolean, language: AppLanguage): ThemeConfig {
  const isRtl = language === 'fa';

  return {
    algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    cssVar: {},
    token: {
      colorPrimary: '#1677ff',
      borderRadius: 8,
      fontFamily: isRtl
        ? "system-ui, -apple-system, 'Segoe UI', Tahoma, Arial, sans-serif"
        : "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif",
      lineHeight: isRtl ? 1.7 : 1.5714,
    },
    components: {
      Button: {
        primaryShadow: 'none',
      },
      Card: {
        borderRadiusLG: 12,
      },
      Layout: {
        headerPadding: '0 24px',
      },
    },
  };
}
