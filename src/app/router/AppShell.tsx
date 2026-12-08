import { DashboardOutlined } from '@ant-design/icons';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { useThemeMode } from '@/app/providers/ThemeContext';
import { useLogoutMutation } from '@/features/auth';
import { MainLayout } from '@/shared/layouts/MainLayout';

export function AppShell() {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const location = useLocation();
  const { mode, toggleTheme } = useThemeMode();
  const logoutMutation = useLogoutMutation();

  const menuItems = useMemo(
    () => [
      {
        key: '/',
        icon: <DashboardOutlined />,
        label: t('nav.dashboard'),
      },
    ],
    [t],
  );

  const handleLogout = () => {
    void logoutMutation.mutateAsync().finally(() => {
      void navigate('/login', { replace: true });
    });
  };

  return (
    <MainLayout
      menuItems={menuItems}
      selectedKey={location.pathname}
      onMenuSelect={(key) => void navigate(key)}
      onLogout={handleLogout}
      isLoggingOut={logoutMutation.isPending}
      themeMode={mode}
      onToggleTheme={toggleTheme}
    >
      <Outlet />
    </MainLayout>
  );
}
