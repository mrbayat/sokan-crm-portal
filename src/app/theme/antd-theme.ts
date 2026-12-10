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
      colorPrimary: isDark ? '#3b82f6' : '#1d4ed8',
      colorPrimaryHover: isDark ? '#60a5fa' : '#1e40af',
      colorSuccess: isDark ? '#10b981' : '#059669',
      colorWarning: isDark ? '#f59e0b' : '#d97706',
      colorError: isDark ? '#f87171' : '#dc2626',
      colorBgLayout: isDark ? '#0b1120' : '#f1f5f9',
      colorBgContainer: isDark ? '#111827' : '#ffffff',
      colorBgElevated: isDark ? '#1e293b' : '#f8fafc',
      colorBorder: isDark ? '#263348' : '#e2e8f0',
      colorBorderSecondary: isDark ? '#263348' : '#e2e8f0',
      colorText: isDark ? '#f1f5f9' : '#0f172a',
      colorTextSecondary: isDark ? '#cbd5e1' : '#475569',
      colorTextTertiary: isDark ? '#94a3b8' : '#64748b',
      borderRadius: 10,
      controlHeight: 40,
      controlHeightSM: 32,
      controlHeightLG: 42,
      fontSize: 13.5,
      fontSizeSM: 12,
      fontSizeLG: 15,
      fontSizeHeading4: 19,
      fontFamily,
      lineHeight: isRtl ? 1.7 : 1.5714,
    },
    components: {
      Button: {
        primaryShadow: 'none',
        borderRadius: 9,
        contentFontSize: 12.5,
        contentFontSizeSM: 12,
        paddingInline: 15,
        paddingInlineSM: 11,
        controlHeight: 38,
        controlHeightSM: 31,
        controlHeightLG: 42,
      },
      Card: {
        borderRadiusLG: 10,
        headerFontSize: 14.5,
        paddingLG: 18,
        headerHeight: 46,
      },
      Input: {
        borderRadius: 9,
        controlHeight: 40,
        controlHeightLG: 42,
      },
      Select: {
        borderRadius: 9,
        controlHeight: 40,
      },
      Table: {
        headerBg: isDark ? '#1e293b' : '#f8fafc',
        headerColor: isDark ? '#94a3b8' : '#64748b',
        rowHoverBg: isDark ? '#172554' : '#eff6ff',
        borderColor: isDark ? '#263348' : '#e2e8f0',
        cellPaddingBlock: 12,
        cellPaddingInline: 14,
        fontSize: 12.5,
      },
      Layout: {
        headerBg: isDark ? '#111827' : '#ffffff',
        headerPadding: '0 22px',
        siderBg: isDark ? '#09152b' : '#0f2447',
      },
      Tag: {
        borderRadiusSM: 99,
      },
      Menu: {
        darkItemBg: 'transparent',
        darkSubMenuItemBg: 'transparent',
        darkItemSelectedBg: isDark ? '#3b82f6' : '#1d4ed8',
        darkItemHoverBg: 'rgba(255, 255, 255, 0.1)',
        darkItemColor: '#cbd5e1',
        darkItemSelectedColor: '#ffffff',
        darkGroupTitleColor: '#94a3b8',
      },
    },
  };
}
