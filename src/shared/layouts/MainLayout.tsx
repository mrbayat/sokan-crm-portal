import {
  GlobalOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  MoonOutlined,
  SunOutlined,
} from '@ant-design/icons';
import { Alert, Button, Drawer, Grid, Layout, Menu, Space, Typography, type MenuProps } from 'antd';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import styles from './MainLayout.module.css';

const { Header, Sider, Content } = Layout;

export interface MainLayoutProps {
  children: ReactNode;
  menuItems: NonNullable<MenuProps['items']>;
  selectedKey: string;
  onMenuSelect: (key: string) => void;
  onLogout: () => void;
  isLoggingOut?: boolean | undefined;
  themeMode: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function MainLayout({
  children,
  menuItems,
  selectedKey,
  onMenuSelect,
  onLogout,
  isLoggingOut = false,
  themeMode,
  onToggleTheme,
}: MainLayoutProps) {
  const { t, i18n } = useTranslation('common');
  const screens = Grid.useBreakpoint();
  const isDesktop = Boolean(screens.lg);
  const isOnline = useOnlineStatus();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isRtl = !i18n.language.startsWith('en');

  const handleLanguageToggle = () => {
    void i18n.changeLanguage(isRtl ? 'en' : 'fa');
  };

  const handleMenuClick: MenuProps['onClick'] = ({ key }) => {
    onMenuSelect(key);
    if (!isDesktop) {
      setDrawerOpen(false);
    }
  };

  const sidebarContent = (
    <>
      <div className={styles.brand}>
        <Typography.Text strong>{collapsed && isDesktop ? 'S' : t('app.name')}</Typography.Text>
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
    <Layout className={styles.rootLayout}>
      {isDesktop ? (
        <Sider collapsible collapsed={collapsed} trigger={null} theme={themeMode} width={220}>
          {sidebarContent}
        </Sider>
      ) : (
        <Drawer
          placement={isRtl ? 'right' : 'left'}
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          size={240}
          styles={{ body: { padding: 0 } }}
          title={t('nav.menu')}
        >
          {sidebarContent}
        </Drawer>
      )}

      <Layout>
        <Header className={styles.header} style={{ background: 'transparent' }}>
          <Button
            type="text"
            aria-label={t('nav.menu')}
            icon={
              isDesktop ? (
                collapsed ? (
                  <MenuUnfoldOutlined className="rtl-mirror" />
                ) : (
                  <MenuFoldOutlined className="rtl-mirror" />
                )
              ) : (
                <MenuUnfoldOutlined className="rtl-mirror" />
              )
            }
            onClick={() => (isDesktop ? setCollapsed((prev) => !prev) : setDrawerOpen(true))}
          />

          <Space size="small">
            <Button
              type="text"
              icon={<GlobalOutlined />}
              aria-label={t('nav.switchLanguage')}
              onClick={handleLanguageToggle}
            >
              {isRtl ? 'EN' : 'FA'}
            </Button>

            <Button
              type="text"
              icon={themeMode === 'dark' ? <SunOutlined /> : <MoonOutlined />}
              aria-label={t('nav.toggleTheme')}
              onClick={onToggleTheme}
            />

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

        <Content className={styles.content}>
          {!isOnline ? (
            <Alert
              type="warning"
              showIcon
              title={t('app.offlineBanner')}
              className={styles.offlineBanner ?? ''}
            />
          ) : null}
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}
