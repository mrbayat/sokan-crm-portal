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
    <div className="auth-shell auth-shell-bg relative flex min-h-dvh w-full flex-col items-center overflow-x-hidden px-5 pt-3 text-white sm:px-8 sm:pt-4">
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

      <main className="relative z-10 flex w-full max-w-[430px] flex-1 flex-col items-center justify-center gap-3.5 py-2">
        <AuthEmblemPedestal />
        <Card variant="borderless" className="auth-login-card w-full">
          {children}
        </Card>
      </main>

      <footer className="relative z-10 w-full max-w-[430px] pb-[calc(0.5rem+env(safe-area-inset-bottom))] text-center">
        <p className="m-0 text-[12px] leading-[18px] font-medium text-slate-300/90 tabular-nums">
          {t('auth.cardFooter')}
        </p>
      </footer>
    </div>
  );
}
