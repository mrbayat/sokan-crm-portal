import { theme, type ThemeConfig } from 'antd';
import { getFontConfig } from '@/shared/config/fonts';

export type AppLanguage = 'fa' | 'en';

export function getAntdTheme(isDark: boolean, language: AppLanguage): ThemeConfig {
  const isRtl = language === 'fa';
  const { fontFamily } = getFontConfig(language);

  return {
    algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    cssVar: {},
    token: {
      colorPrimary: '#1d4ed8',
      borderRadius: 10,
      fontFamily,
      lineHeight: isRtl ? 1.7 : 1.5714,
    },
    components: {
      Button: {
        primaryShadow: 'none',
        borderRadius: 10,
        controlHeightLG: 46,
      },
      Card: {
        borderRadiusLG: 16,
      },
      Input: {
        borderRadius: 10,
        controlHeightLG: 44,
      },
      Layout: {
        headerPadding: '0 24px',
      },
    },
  };
}
