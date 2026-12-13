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
      colorPrimary: isDark ? '#eef2f8' : '#0f172a',
      colorPrimaryHover: isDark ? '#ffffff' : '#1e293b',
      colorPrimaryActive: isDark ? '#c7d0de' : '#0b1220',
      colorTextLightSolid: isDark ? '#0b1220' : '#ffffff',
      colorInfo: isDark ? '#5bb7f0' : '#0369a1',
      colorLink: isDark ? '#5bb7f0' : '#0369a1',
      colorLinkHover: isDark ? '#7cc8f5' : '#075985',
      colorSuccess: isDark ? '#46d39c' : '#047857',
      colorSuccessBg: isDark ? '#143026' : '#e3f5eb',
      colorSuccessBgHover: isDark ? '#1a3a2e' : '#d4f0e0',
      colorSuccessBorder: isDark ? '#1f4636' : '#c5e8d6',
      colorWarning: isDark ? '#f2b25c' : '#b45309',
      colorError: isDark ? '#f87171' : '#c81e1e',
      colorBgLayout: isDark ? '#090d16' : '#f3f4f6',
      colorBgContainer: isDark ? '#10151f' : '#ffffff',
      colorBgElevated: isDark ? '#10151f' : '#ffffff',
      colorBorder: isDark ? '#232c3b' : '#e3e6eb',
      colorBorderSecondary: isDark ? '#1a2230' : '#eef0f3',
      colorText: isDark ? '#eef2f8' : '#0b1220',
      colorTextSecondary: isDark ? '#c7d0de' : '#334155',
      colorTextTertiary: isDark ? '#9aa5b7' : '#5b6474',
      colorTextQuaternary: isDark ? '#6c778a' : '#8a93a3',
      borderRadius: 12,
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
        primaryColor: isDark ? '#0b1220' : '#ffffff',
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
        borderRadiusLG: 16,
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
        optionSelectedBg: isDark ? '#2a2210' : '#faf3e2',
        optionSelectedColor: isDark ? '#eef2f8' : '#0b1220',
        optionActiveBg: isDark ? '#1a2230' : '#f1f5f9',
        optionSelectedFontWeight: 600,
      },
      Table: {
        headerBg: isDark ? '#141b27' : '#f8fafc',
        headerColor: isDark ? '#9aa5b7' : '#5b6474',
        rowHoverBg: isDark ? '#0e2638' : '#e6f1f8',
        borderColor: isDark ? '#232c3b' : '#e3e6eb',
        cellPaddingBlock: 12,
        cellPaddingInline: 14,
        fontSize: 12.5,
      },
      Layout: {
        headerBg: isDark ? '#10151f' : '#ffffff',
        headerPadding: '0 22px',
        siderBg: isDark ? '#090d16' : '#0f172a',
      },
      Tag: {
        borderRadiusSM: 99,
      },
      Menu: {
        darkItemBg: 'transparent',
        darkSubMenuItemBg: 'transparent',
        darkItemSelectedBg: isDark ? '#5bb7f0' : '#0369a1',
        darkItemHoverBg: 'rgba(255, 255, 255, 0.08)',
        darkItemColor: '#c7d0de',
        darkItemSelectedColor: isDark ? '#0b1220' : '#ffffff',
        darkGroupTitleColor: '#9aa5b7',
      },
    },
  };
}
