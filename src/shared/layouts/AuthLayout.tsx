import { DesktopOutlined, GlobalOutlined, MoonOutlined, SunOutlined } from '@ant-design/icons';
import { Button, Card, Space } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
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

  return (
    <div className="flex min-h-dvh flex-col bg-bg-layout p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-text-primary">
      <div className="flex justify-end gap-2">
        <Space size="small">
          <Button
            type="text"
            icon={<GlobalOutlined />}
            aria-label={t('nav.switchLanguage')}
            onClick={toggleLanguage}
          >
            {isRtl ? 'EN' : 'FA'}
          </Button>
          <Button
            type="text"
            icon={themeModeIcon(themeMode)}
            aria-label={t('nav.toggleTheme')}
            onClick={cycleThemeMode}
          />
        </Space>
      </div>
      <div className="flex flex-1 items-center justify-center">
        <Card variant="outlined" className="w-full max-w-[420px]">
          {children}
        </Card>
      </div>
    </div>
  );
}
