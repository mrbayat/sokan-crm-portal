import {
  BellOutlined,
  DesktopOutlined,
  GlobalOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  MoonOutlined,
  SunOutlined,
} from '@ant-design/icons';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Drawer,
  Dropdown,
  Grid,
  Layout,
  Menu,
  Typography,
  type MenuProps,
} from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { UI_FEATURES } from '@/shared/config/uiFeatures';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { useResolvedTheme } from '@/shared/hooks/useResolvedTheme';
import { useUiStore } from '@/shared/stores/uiStore';

const { Header, Sider, Content } = Layout;

export interface OverdueAlertItem {
  id: string;
  trackingCode: string;
  title: string;
  onClick: () => void;
}

export interface MainLayoutUserIdentity {
  fullName: string;
  roleLabel: string;
  rankAndTitle?: string | undefined;
  organizationUnit?: string | undefined;
}

export interface MainLayoutProps {
  children: ReactNode;
  menuItems: NonNullable<MenuProps['items']>;
  selectedKey: string;
  onMenuSelect: (key: string) => void;
  onLogout: () => void;
  isLoggingOut?: boolean | undefined;
  breadcrumbTitle?: string | undefined;
  overdueAlerts?: OverdueAlertItem[] | undefined;
  userIdentity?: MainLayoutUserIdentity | undefined;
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
  breadcrumbTitle,
  overdueAlerts = [],
  userIdentity,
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

  const siderBgStyle = {
    background:
      resolvedTheme === 'dark'
        ? 'linear-gradient(180deg, #09152b 0%, #11254a 100%)'
        : 'linear-gradient(180deg, #0f2447 0%, #173463 100%)',
  };

  const sidebarContent = (
    <div className="flex h-full flex-col text-slate-200" style={siderBgStyle}>
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-4">
        <div className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-white/15 text-base font-extrabold text-white">
          {t('app.shortName')}
        </div>
        {!(sidebarCollapsed && isDesktop) ? (
          <div className="min-w-0">
            <div className="truncate text-sm font-extrabold text-white">{t('app.name')}</div>
            <div className="truncate text-[11px] text-slate-400">{t('app.subtitle')}</div>
          </div>
        ) : null}
      </div>

      <div className="flex-1 overflow-y-auto py-3">
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={handleMenuClick}
          className="border-e-0 bg-transparent"
        />
      </div>

      {!(sidebarCollapsed && isDesktop) ? (
        <div className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-[11.5px] text-slate-400">
          <span>{t('app.subsystemFooter')}</span>
        </div>
      ) : null}
    </div>
  );

  const alertsMenuItems: MenuProps['items'] = overdueAlerts.length
    ? overdueAlerts.map((item) => ({
        key: item.id,
        label: (
          <div className="flex flex-col py-0.5">
            <span className="font-mono text-xs font-bold text-danger" dir="ltr">
              {item.trackingCode}
            </span>
            <span className="max-w-[240px] truncate text-xs text-text-secondary">{item.title}</span>
          </div>
        ),
        onClick: item.onClick,
      }))
    : [
        {
          key: 'empty',
          disabled: true,
          label: <span className="text-xs text-text-secondary">{t('nav.noOverdueAlerts')}</span>,
        },
      ];

  const userInitial = userIdentity?.fullName
    ? (userIdentity.fullName.trim().split(/\s+/).slice(-1)[0]?.charAt(0) ?? 'س')
    : 'س';

  const profileMenuItems: MenuProps['items'] = [
    ...(userIdentity
      ? [
          {
            key: 'identity-header',
            disabled: true,
            label: (
              <div className="cursor-default py-1">
                <div className="text-xs font-bold text-text-primary">{userIdentity.fullName}</div>
                {userIdentity.rankAndTitle ? (
                  <div className="text-[11px] text-text-secondary">{userIdentity.rankAndTitle}</div>
                ) : null}
                {userIdentity.organizationUnit ? (
                  <div className="text-[11px] text-text-secondary">
                    {userIdentity.organizationUnit}
                  </div>
                ) : null}
              </div>
            ),
          },
          { type: 'divider' as const },
        ]
      : []),
    {
      key: 'logout',
      danger: true,
      icon: <LogoutOutlined className="rtl-mirror" />,
      label: t('nav.logout'),
      onClick: onLogout,
    },
  ];

  return (
    <Layout className="min-h-dvh bg-bg-layout">
      {isDesktop ? (
        <Sider
          collapsible
          collapsed={sidebarCollapsed}
          trigger={null}
          theme="dark"
          width={268}
          style={siderBgStyle}
          className="no-print"
        >
          {sidebarContent}
        </Sider>
      ) : (
        <Drawer
          placement={isRtl ? 'right' : 'left'}
          open={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
          size={268}
          styles={{ body: { padding: 0 } }}
          title={t('nav.menu')}
          className="no-print"
        >
          {sidebarContent}
        </Drawer>
      )}

      <Layout>
        <Header className="no-print flex h-16 items-center justify-between border-b border-border-base bg-bg-surface px-4 text-text-primary">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              type="default"
              className="inline-flex size-9 items-center justify-center rounded-[9px] border-border-base bg-bg-surface p-0 text-text-secondary"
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

            {breadcrumbTitle ? (
              <div className="hidden items-center gap-2 truncate text-[13px] text-text-secondary sm:flex">
                <span>{t('app.name')}</span>
                <span>/</span>
                <Typography.Text strong className="truncate">
                  {breadcrumbTitle}
                </Typography.Text>
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-2.5">
            {UI_FEATURES.showLocaleControls ? (
              <Button
                type="default"
                className="inline-flex h-9 items-center justify-center rounded-[9px] border-border-base bg-bg-surface px-2.5 text-text-secondary"
                icon={<GlobalOutlined />}
                aria-label={t('nav.switchLanguage')}
                onClick={toggleLanguage}
              >
                {isRtl ? 'EN' : 'FA'}
              </Button>
            ) : null}

            {UI_FEATURES.showThemeControls ? (
              <Button
                type="default"
                className="inline-flex size-9 items-center justify-center rounded-[9px] border-border-base bg-bg-surface p-0 text-text-secondary"
                icon={themeModeIcon(themeMode)}
                aria-label={t('nav.toggleTheme')}
                onClick={cycleThemeMode}
              />
            ) : null}

            <Dropdown menu={{ items: alertsMenuItems }} trigger={['click']} placement="bottomRight">
              <Badge count={overdueAlerts.length} size="small" overflowCount={99}>
                <Button
                  type="default"
                  className="inline-flex size-9 items-center justify-center rounded-[9px] border-border-base bg-bg-surface p-0 text-text-secondary"
                  icon={<BellOutlined />}
                  aria-label={t('nav.overdueAlertsTitle')}
                />
              </Badge>
            </Dropdown>

            {userIdentity ? (
              <Dropdown
                menu={{ items: profileMenuItems }}
                trigger={['click']}
                placement="bottomRight"
              >
                <Button
                  type="text"
                  className="inline-flex h-10 items-center gap-2.5 rounded-[10px] border border-border-base bg-bg-subtle px-2.5 py-0"
                >
                  <Avatar size={30} className="shrink-0 bg-brand text-xs font-bold text-white">
                    {userInitial}
                  </Avatar>
                  {isDesktop ? (
                    <div className="flex flex-col text-start leading-tight">
                      <span className="text-[12.5px] font-bold text-text-primary">
                        {userIdentity.fullName}
                      </span>
                      <span className="text-[11px] font-semibold text-brand">
                        {userIdentity.roleLabel}
                      </span>
                    </div>
                  ) : null}
                </Button>
              </Dropdown>
            ) : (
              <Button
                type="text"
                danger
                icon={<LogoutOutlined className="rtl-mirror" />}
                loading={isLoggingOut}
                onClick={onLogout}
              >
                {isDesktop ? t('nav.logout') : null}
              </Button>
            )}
          </div>
        </Header>

        <Content className="mx-auto w-full max-w-[1620px] p-5 pb-[calc(2.5rem+env(safe-area-inset-bottom))]">
          {!isOnline ? (
            <Alert type="warning" showIcon title={t('app.offlineBanner')} className="mb-4" />
          ) : null}
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}
