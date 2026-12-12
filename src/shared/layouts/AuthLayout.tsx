import { DesktopOutlined, GlobalOutlined, MoonOutlined, SunOutlined } from '@ant-design/icons';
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

      <main className="relative z-10 mx-auto flex w-full max-w-[560px] flex-1 flex-col items-center justify-center gap-5 py-4">
        <section className="flex w-full flex-col items-center justify-center text-center">
          <div className="mb-3">
            <AuthEmblemPedestal />
          </div>

          <h1 className="m-0 text-[28px] leading-[1.35] font-bold text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.65)] sm:text-[32px]">
            <span>{t('auth.heroTitlePrefix')} </span>
            <span className="text-[#e2be62]">{t('auth.heroTitleHighlight')}</span>
          </h1>
        </section>

        <section className="w-full max-w-[490px]">
          <Card variant="borderless" className="auth-login-card w-full">
            {children}
          </Card>
        </section>
      </main>

      <footer className="relative z-10 mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-2 pb-[calc(0.6rem+env(safe-area-inset-bottom))] pt-1 text-[11.5px] text-slate-200/85">
        <span>{t('auth.footerOrg')}</span>
        <span>{t('auth.footerNetwork')}</span>
      </footer>
    </div>
  );
}
