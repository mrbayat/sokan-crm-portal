import {
  DesktopOutlined,
  GlobalOutlined,
  MoonOutlined,
  NodeIndexOutlined,
  SafetyCertificateOutlined,
  SunOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import { Button, Card, Space } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AuthEmblemPedestal } from '@/shared/layouts/auth/AuthEmblemPedestal';
import { AuthNavalBackdrop } from '@/shared/layouts/auth/AuthNavalBackdrop';
import '@/shared/layouts/auth/auth-portal.css';
import { UI_FEATURES } from '@/shared/config/uiFeatures';
import { useUiStore } from '@/shared/stores/uiStore';

interface AuthLayoutProps {
  children: ReactNode;
}

function themeModeIcon(themeMode: 'light' | 'dark' | 'system') {
  if (themeMode === 'dark') {
    return <DesktopOutlined />;
  }
  if (themeMode === 'system') {
    return <SunOutlined />;
  }
  return <MoonOutlined />;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  const { t } = useTranslation('common');
  const language = useUiStore((state) => state.language);
  const toggleLanguage = useUiStore((state) => state.toggleLanguage);
  const themeMode = useUiStore((state) => state.themeMode);
  const cycleThemeMode = useUiStore((state) => state.cycleThemeMode);
  const isRtl = language === 'fa';
  const showToolbar = UI_FEATURES.showLocaleControls || UI_FEATURES.showThemeControls;

  const features = [
    {
      key: 'stages',
      icon: <NodeIndexOutlined />,
      iconClass: 'auth-hero-feature-icon--blue',
      title: t('auth.heroFeature1Title'),
      subtitle: t('auth.heroFeature1Subtitle'),
    },
    {
      key: 'audit',
      icon: <UnorderedListOutlined />,
      iconClass: 'auth-hero-feature-icon--gold',
      title: t('auth.heroFeature2Title'),
      subtitle: t('auth.heroFeature2Subtitle'),
    },
    {
      key: 'sod',
      icon: <SafetyCertificateOutlined />,
      iconClass: 'auth-hero-feature-icon--teal',
      title: t('auth.heroFeature3Title'),
      subtitle: t('auth.heroFeature3Subtitle'),
    },
  ];

  return (
    <div className="auth-shell auth-shell-bg relative flex min-h-dvh w-full flex-col overflow-x-hidden px-5 pt-3 text-white sm:px-8 lg:px-14 lg:pt-4">
      <AuthNavalBackdrop />

      {showToolbar ? (
        <div className="absolute top-4 end-4 z-20">
          <Space size="small">
            {UI_FEATURES.showLocaleControls ? (
              <Button
                type="text"
                className="auth-toolbar-btn"
                icon={<GlobalOutlined />}
                aria-label={t('nav.switchLanguage')}
                onClick={toggleLanguage}
              >
                {isRtl ? 'EN' : 'FA'}
              </Button>
            ) : null}
            {UI_FEATURES.showThemeControls ? (
              <Button
                type="text"
                className="auth-toolbar-btn"
                icon={themeModeIcon(themeMode)}
                aria-label={t('nav.toggleTheme')}
                onClick={cycleThemeMode}
              />
            ) : null}
          </Space>
        </div>
      ) : null}

      <main className="relative z-10 mx-auto flex w-full max-w-[1200px] flex-1 flex-col items-center justify-center gap-6 py-2 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
        <section className="flex w-full max-w-[540px] flex-col items-center text-center lg:items-start lg:text-start">
          <div className="mb-3 lg:mb-4 lg:scale-110 lg:origin-start">
            <AuthEmblemPedestal />
          </div>

          <div className="auth-hero-pill mb-3 inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-[12px] font-medium">
            <span aria-hidden>⚓</span>
            <span>{t('auth.heroPill')}</span>
          </div>

          <h1 className="m-0 mb-2.5 text-[28px] leading-[1.35] font-bold text-white sm:text-[34px] lg:text-[40px]">
            <span>{t('auth.heroTitlePrefix')} </span>
            <span className="text-[#e2be62]">{t('auth.heroTitleHighlight')}</span>
          </h1>

          <p className="m-0 mb-4 max-w-[500px] text-[13.5px] leading-[1.85] text-slate-200/90 sm:text-[14px]">
            {t('auth.heroDescription')}
          </p>

          <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
            {features.map((item) => (
              <div
                key={item.key}
                className="auth-hero-feature flex items-center gap-3 rounded-xl px-3.5 py-3 text-start"
              >
                <span className={`auth-hero-feature-icon ${item.iconClass}`} aria-hidden>
                  {item.icon}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[13.5px] font-bold text-white" dir="auto">
                    {item.title}
                  </div>
                  <div className="truncate text-[11px] text-slate-300">{item.subtitle}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="w-full max-w-[490px] shrink-0">
          <Card variant="borderless" className="auth-login-card w-full">
            {children}
          </Card>
        </section>
      </main>

      <footer className="relative z-10 mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-2 pb-[calc(0.6rem+env(safe-area-inset-bottom))] pt-1 text-[11.5px] text-slate-300/80">
        <span>{t('auth.footerOrg')}</span>
        <span>{t('auth.footerNetwork')}</span>
      </footer>
    </div>
  );
}
