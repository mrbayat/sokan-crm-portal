import {
  DesktopOutlined,
  GlobalOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  MoonOutlined,
  SunOutlined,
} from '@ant-design/icons';
import { Alert, Button, Drawer, Grid, Layout, Menu, Space, Typography, type MenuProps } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { UI_FEATURES } from '@/shared/config/uiFeatures';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { useResolvedTheme } from '@/shared/hooks/useResolvedTheme';
import { useUiStore } from '@/shared/stores/uiStore';

const { Header, Sider, Content } = Layout;

export interface MainLayoutProps {
  children: ReactNode;
  menuItems: NonNullable<MenuProps['items']>;
  selectedKey: string;
  onMenuSelect: (key: string) => void;
  onLogout: () => void;
  isLoggingOut?: boolean | undefined;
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

export function MainLayout({
  children,
  menuItems,
  selectedKey,
  onMenuSelect,
  onLogout,
  isLoggingOut = false,
}: MainLayoutProps) {
  const { t } = useTranslation('common');
  const screens = Grid.useBreakpoint();
  const isDesktop = Boolean(screens.lg);
  const isOnline = useOnlineStatus();
  const resolvedTheme = useResolvedTheme();
  const language = useUiStore((state) => state.language);
  const toggleLanguage = useUiStore((state) => state.toggleLanguage);
  const themeMode = useUiStore((state) => state.themeMode);
  const cycleThemeMode = useUiStore((state) => state.cycleThemeMode);
  const sidebarCollapsed = useUiStore((state) => state.sidebarCollapsed);
  const toggleSidebarCollapsed = useUiStore((state) => state.toggleSidebarCollapsed);
  const mobileDrawerOpen = useUiStore((state) => state.mobileDrawerOpen);
  const setMobileDrawerOpen = useUiStore((state) => state.setMobileDrawerOpen);

  const isRtl = language === 'fa';

  const handleMenuClick: MenuProps['onClick'] = ({ key }) => {
    onMenuSelect(key);
    if (!isDesktop) {
      setMobileDrawerOpen(false);
    }
  };

  const sidebarContent = (
    <>
      <div className="px-4 py-4 text-start font-semibold text-text-primary">
        <Typography.Text strong>
          {sidebarCollapsed && isDesktop ? 'S' : t('app.name')}
        </Typography.Text>
      </div>
      <Menu
        mode="inline"
        selectedKeys={[selectedKey]}
        items={menuItems}
        onClick={handleMenuClick}
      />
    </>
  );

  return (
    <Layout className="min-h-dvh bg-bg-layout">
      {isDesktop ? (
        <Sider
          collapsible
          collapsed={sidebarCollapsed}
          trigger={null}
          theme={resolvedTheme}
          width={220}
        >
          {sidebarContent}
        </Sider>
      ) : (
        <Drawer
          placement={isRtl ? 'right' : 'left'}
          open={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
          size={240}
          styles={{ body: { padding: 0 } }}
          title={t('nav.menu')}
        >
          {sidebarContent}
        </Drawer>
      )}

      <Layout>
        <Header className="flex items-center justify-between border-b border-border-base bg-transparent px-4 text-text-primary">
          <Button
            type="text"
            aria-label={t('nav.menu')}
            icon={
              isDesktop ? (
                sidebarCollapsed ? (
                  <MenuUnfoldOutlined className="rtl-mirror" />
                ) : (
                  <MenuFoldOutlined className="rtl-mirror" />
                )
              ) : (
                <MenuUnfoldOutlined className="rtl-mirror" />
              )
            }
            onClick={() => (isDesktop ? toggleSidebarCollapsed() : setMobileDrawerOpen(true))}
          />

          <Space size="small">
            {UI_FEATURES.showLocaleControls ? (
              <Button
                type="text"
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
                icon={themeModeIcon(themeMode)}
                aria-label={t('nav.toggleTheme')}
                onClick={cycleThemeMode}
              />
            ) : null}

            <Button
              type="text"
              danger
              icon={<LogoutOutlined className="rtl-mirror" />}
              loading={isLoggingOut}
              onClick={onLogout}
            >
              {isDesktop ? t('nav.logout') : null}
            </Button>
          </Space>
        </Header>

        <Content className="p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          {!isOnline ? (
            <Alert type="warning" showIcon title={t('app.offlineBanner')} className="mb-4" />
          ) : null}
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}
