import {
  BellOutlined,
  DesktopOutlined,
  DownOutlined,
  GlobalOutlined,
  KeyOutlined,
  LogoutOutlined,
  MenuOutlined,
  MoonOutlined,
  SearchOutlined,
  SunOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Alert, Avatar, Button, Drawer, Dropdown, Grid, Layout, type MenuProps } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { UI_FEATURES } from '@/shared/config/uiFeatures';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { useUiStore } from '@/shared/stores/uiStore';

const { Content } = Layout;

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
  isGoldAvatar?: boolean | undefined;
}

export interface TopNavChildItem {
  key: string;
  label: string;
  disabled?: boolean | undefined;
  isActive?: boolean | undefined;
}

export interface TopNavItem {
  key: string;
  label: string;
  icon: ReactNode;
  badge?: string | number | undefined;
  badgeAriaLabel?: string | undefined;
  disabled?: boolean | undefined;
  soonLabel?: string | undefined;
  title?: string | undefined;
  isActive?: boolean | undefined;
  children?: TopNavChildItem[] | undefined;
}

export interface MainLayoutProps {
  children: ReactNode;
  navItems: TopNavItem[];
  onNavSelect: (key: string) => void;
  onLogout: () => void;
  onOpenProfile?: (() => void) | undefined;
  onOpenChangePassword?: (() => void) | undefined;
  isLoggingOut?: boolean | undefined;
  onOpenCommandPalette?: (() => void) | undefined;
  overdueAlerts?: OverdueAlertItem[] | undefined;
  userIdentity?: MainLayoutUserIdentity | undefined;
  subtitle?: string | undefined;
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
  navItems,
  onNavSelect,
  onLogout,
  onOpenProfile,
  onOpenChangePassword,
  isLoggingOut = false,
  onOpenCommandPalette,
  overdueAlerts = [],
  userIdentity,
}: MainLayoutProps) {
  const { t } = useTranslation('common');
  const screens = Grid.useBreakpoint();
  const isDesktop = Boolean(screens.lg);
  const isSmUp = Boolean(screens.sm);
  const isOnline = useOnlineStatus();
  const language = useUiStore((state) => state.language);
  const toggleLanguage = useUiStore((state) => state.toggleLanguage);
  const themeMode = useUiStore((state) => state.themeMode);
  const cycleThemeMode = useUiStore((state) => state.cycleThemeMode);
  const mobileDrawerOpen = useUiStore((state) => state.mobileDrawerOpen);
  const setMobileDrawerOpen = useUiStore((state) => state.setMobileDrawerOpen);

  const isRtl = language === 'fa';

  const closeMobileDrawer = () => {
    if (!isDesktop) {
      setMobileDrawerOpen(false);
    }
  };

  const handleNavClick = (item: TopNavItem) => {
    if (item.disabled || item.children?.length) return;
    onNavSelect(item.key);
    closeMobileDrawer();
  };

  const handleChildNavClick = (child: TopNavChildItem) => {
    if (child.disabled) return;
    onNavSelect(child.key);
    closeMobileDrawer();
  };

  const renderNavButton = (item: TopNavItem) => {
    const hasChildren = Boolean(item.children?.length);
    const button = (
      <button
        type="button"
        disabled={item.disabled}
        aria-disabled={item.disabled || undefined}
        aria-current={item.isActive ? 'page' : undefined}
        aria-haspopup={hasChildren ? 'menu' : undefined}
        title={item.title}
        onClick={() => handleNavClick(item)}
        className="sokan-mod"
      >
        <span className="inline-flex text-[15px]" aria-hidden>
          {item.icon}
        </span>
        <span>{item.label}</span>
        {hasChildren ? <DownOutlined className="text-[10px] opacity-70" aria-hidden /> : null}
        {item.badge !== undefined ? (
          <span className="sokan-mod-badge" aria-label={item.badgeAriaLabel}>
            {item.badge}
          </span>
        ) : null}
        {item.soonLabel ? <span className="sokan-soon-chip">{item.soonLabel}</span> : null}
      </button>
    );

    if (!hasChildren || item.disabled) {
      return <span key={item.key}>{button}</span>;
    }

    const menuItems: NonNullable<MenuProps['items']> = (item.children ?? []).map((child) => ({
      key: child.key,
      ...(child.disabled ? { disabled: true } : {}),
      label: (
        <span className={child.isActive ? 'font-semibold text-accent' : undefined}>
          {child.label}
        </span>
      ),
      onClick: () => handleChildNavClick(child),
    }));

    return (
      <Dropdown key={item.key} menu={{ items: menuItems }} trigger={['click']} placement="bottom">
        {button}
      </Dropdown>
    );
  };

  const alertsMenuItems: MenuProps['items'] = overdueAlerts.length
    ? overdueAlerts.map((item) => ({
        key: item.id,
        label: (
          <div className="flex flex-col py-0.5">
            <span className="sokan-code text-xs font-bold text-danger">{item.trackingCode}</span>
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

  const shortDisplayName = userIdentity?.fullName
    ? userIdentity.fullName.trim().split(/\s+/).slice(-2).join(' ')
    : '';

  const profileMenuItems: MenuProps['items'] = [
    ...(userIdentity
      ? [
          {
            key: 'identity-header',
            disabled: true,
            label: (
              <div className="cursor-default py-1.5">
                <div className="text-[13px] font-bold text-text-primary">
                  {userIdentity.fullName}
                </div>
                <div className="mt-0.5 text-[11.5px] font-medium text-accent">
                  {userIdentity.roleLabel}
                </div>
                {userIdentity.rankAndTitle ? (
                  <div className="mt-0.5 text-[11px] text-text-secondary">
                    {userIdentity.rankAndTitle}
                  </div>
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
    ...(onOpenProfile
      ? [
          {
            key: 'profile',
            icon: <UserOutlined />,
            label: t('auth.profileMenu'),
            onClick: onOpenProfile,
          },
        ]
      : []),
    ...(onOpenChangePassword
      ? [
          {
            key: 'change-password',
            icon: <KeyOutlined />,
            label: t('auth.changePasswordMenu'),
            onClick: onOpenChangePassword,
          },
        ]
      : []),
    {
      key: 'logout',
      danger: true,
      disabled: isLoggingOut,
      icon: <LogoutOutlined className="rtl-mirror" />,
      label: t('nav.logout'),
      onClick: onLogout,
    },
  ];

  return (
    <Layout className="min-h-dvh bg-bg-layout">
      <header className="sokan-topnav no-print">
        <div className="mx-auto flex h-[64px] max-w-[1680px] items-center gap-1.5 px-3 sm:h-[68px] sm:gap-4 sm:px-8">
          {!isDesktop ? (
            <button
              type="button"
              className="sokan-ib"
              aria-label={t('nav.menu')}
              onClick={() => setMobileDrawerOpen(true)}
            >
              <MenuOutlined />
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => onNavSelect('/')}
            aria-label={t('app.name')}
            className="flex shrink-0 cursor-pointer items-center gap-2.5 border-y-0 border-s-0 border-e border-solid border-white/10 bg-transparent pe-2.5 text-start sm:pe-4"
          >
            <img
              src="/logo/logo.webp"
              alt=""
              className="sokan-topnav-logo-img h-10 w-10 shrink-0 object-contain"
            />
            <span className="sokan-topnav-logo-title text-base font-semibold tracking-tight">
              {t('app.name')}
            </span>
          </button>

          {isDesktop ? (
            <nav
              className="flex min-w-0 items-center gap-1 overflow-x-auto"
              aria-label={t('nav.modulesAriaLabel')}
            >
              {navItems.map((item) => renderNavButton(item))}
            </nav>
          ) : null}

          <div className="ms-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            {onOpenCommandPalette ? (
              isDesktop ? (
                <button
                  type="button"
                  className="sokan-kbar"
                  aria-label={t('nav.quickSearchAria')}
                  onClick={onOpenCommandPalette}
                >
                  <SearchOutlined aria-hidden />
                  <span>{t('nav.quickSearch')}</span>
                  <span className="sokan-kbd ms-auto">Ctrl K</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="sokan-ib"
                  aria-label={t('nav.quickSearchAria')}
                  onClick={onOpenCommandPalette}
                >
                  <SearchOutlined aria-hidden />
                </button>
              )
            ) : null}

            {isSmUp && UI_FEATURES.showLocaleControls ? (
              <Button
                type="default"
                className="inline-flex h-[44px] items-center justify-center rounded-[12px] border-border-base bg-bg-surface px-2.5 text-text-secondary"
                icon={<GlobalOutlined />}
                aria-label={t('nav.switchLanguage')}
                onClick={toggleLanguage}
              >
                {isRtl ? 'EN' : 'FA'}
              </Button>
            ) : null}

            {isSmUp && UI_FEATURES.showThemeControls ? (
              <button
                type="button"
                className="sokan-ib"
                aria-label={t('nav.toggleTheme')}
                onClick={cycleThemeMode}
              >
                {themeModeIcon(themeMode)}
              </button>
            ) : null}

            <Dropdown menu={{ items: alertsMenuItems }} trigger={['click']} placement="bottomRight">
              <button type="button" className="sokan-ib" aria-label={t('nav.overdueAlertsTitle')}>
                <BellOutlined aria-hidden />
                {overdueAlerts.length > 0 ? (
                  <span className="sokan-ib-cnt">
                    {overdueAlerts.length > 99 ? '99+' : overdueAlerts.length}
                  </span>
                ) : null}
              </button>
            </Dropdown>

            {userIdentity ? (
              <Dropdown
                menu={{ items: profileMenuItems }}
                trigger={['click']}
                placement="bottomRight"
              >
                <button type="button" className="sokan-mebtn" aria-haspopup="menu">
                  <Avatar
                    size={34}
                    className={`shrink-0 text-[13px] font-semibold ${
                      userIdentity.isGoldAvatar ? 'sokan-av-gold' : 'sokan-mebtn-av'
                    }`}
                  >
                    {userInitial}
                  </Avatar>
                  {isDesktop ? (
                    <>
                      <span className="flex flex-col text-start leading-tight">
                        <span className="sokan-mebtn-name whitespace-nowrap text-[12.8px] font-semibold">
                          {shortDisplayName}
                        </span>
                        <span className="sokan-mebtn-role whitespace-nowrap text-[11px] font-medium">
                          {userIdentity.roleLabel}
                        </span>
                      </span>
                      <DownOutlined className="text-[11px] text-[#aeb9d2]" aria-hidden />
                    </>
                  ) : null}
                </button>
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
        </div>
      </header>

      {!isDesktop ? (
        <Drawer
          placement={isRtl ? 'right' : 'left'}
          open={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
          size={280}
          title={t('nav.menu')}
          className="no-print"
        >
          <nav
            className="sokan-drawer-nav flex flex-col gap-1.5"
            aria-label={t('nav.modulesAriaLabel')}
          >
            {navItems.map((item) =>
              item.children?.length ? (
                <div key={item.key} className="flex flex-col gap-1">
                  <div className="sokan-mod h-11 w-full cursor-default justify-start opacity-80">
                    <span className="inline-flex text-[15px]" aria-hidden>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </div>
                  {item.children.map((child) => (
                    <button
                      key={child.key}
                      type="button"
                      disabled={child.disabled}
                      aria-disabled={child.disabled || undefined}
                      aria-current={child.isActive ? 'page' : undefined}
                      onClick={() => handleChildNavClick(child)}
                      className="sokan-mod h-10 w-full justify-start ps-8"
                    >
                      <span>{child.label}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <button
                  key={item.key}
                  type="button"
                  disabled={item.disabled}
                  aria-disabled={item.disabled || undefined}
                  aria-current={item.isActive ? 'page' : undefined}
                  title={item.title}
                  onClick={() => handleNavClick(item)}
                  className="sokan-mod h-11 w-full justify-start"
                >
                  <span className="inline-flex text-[15px]" aria-hidden>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                  {item.badge !== undefined ? (
                    <span className="sokan-mod-badge ms-auto" aria-label={item.badgeAriaLabel}>
                      {item.badge}
                    </span>
                  ) : null}
                  {item.soonLabel ? (
                    <span className="sokan-soon-chip ms-auto">{item.soonLabel}</span>
                  ) : null}
                </button>
              ),
            )}
          </nav>
          {!isSmUp && (UI_FEATURES.showLocaleControls || UI_FEATURES.showThemeControls) ? (
            <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-4">
              {UI_FEATURES.showLocaleControls ? (
                <Button
                  type="default"
                  className="inline-flex h-[40px] flex-1 items-center justify-center rounded-[10px]"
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
                  className="inline-flex h-[40px] flex-1 items-center justify-center rounded-[10px]"
                  icon={themeModeIcon(themeMode)}
                  aria-label={t('nav.toggleTheme')}
                  onClick={cycleThemeMode}
                />
              ) : null}
            </div>
          ) : null}
        </Drawer>
      ) : null}

      <div className="relative flex flex-1 flex-col">
        <div className="sokan-band no-print" aria-hidden="true">
          <svg viewBox="0 0 600 300" className="absolute inset-y-0 end-0 h-full w-auto opacity-90">
            <g fill="none" stroke="currentColor">
              {[40, 80, 120, 160, 200, 240, 280].map((r) => (
                <circle key={r} cx="600" cy="300" r={r} strokeOpacity={0.5 - r / 800} />
              ))}
              {Array.from({ length: 12 }, (_, a) => {
                const angle = Math.PI + (a * Math.PI) / 24;
                return (
                  <line
                    key={a}
                    x1="600"
                    y1="300"
                    x2={600 + 340 * Math.cos(angle)}
                    y2={300 + 340 * Math.sin(angle)}
                    strokeOpacity="0.12"
                  />
                );
              })}
              <path
                d="M600 300 L260 300 A340 340 0 0 1 306 130 Z"
                fill="url(#sokan-band-sweep)"
                stroke="none"
              />
            </g>
            <defs>
              <linearGradient id="sokan-band-sweep" x1="0" x2="1">
                <stop offset="0" stopColor="#E7C96B" stopOpacity="0" />
                <stop offset="1" stopColor="#E7C96B" stopOpacity="0.18" />
              </linearGradient>
            </defs>
          </svg>
          <img src="/logo/logo.webp" alt="" className="sokan-band-emb" />
        </div>

        <Content className="relative z-10 mx-auto w-full max-w-[1680px] px-4 pt-6 pb-[calc(3.75rem+env(safe-area-inset-bottom))] sm:px-8">
          {!isOnline ? (
            <Alert type="warning" showIcon title={t('app.offlineBanner')} className="mb-4" />
          ) : null}
          {children}
        </Content>
      </div>
    </Layout>
  );
}
