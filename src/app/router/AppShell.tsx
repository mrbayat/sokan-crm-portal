import {
  AppstoreOutlined,
  BarChartOutlined,
  DatabaseOutlined,
  FileTextOutlined,
  FolderOpenOutlined,
  InboxOutlined,
  MoonOutlined,
  PlusOutlined,
  SunOutlined,
  TeamOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation, useNavigate } from 'react-router';
import {
  ChangePasswordModal,
  isAdminUser,
  ProfileModal,
  sessionQueryOptions,
  useLogoutMutation,
} from '@/features/auth';
import { canUserActOnDossier, needRequestsListQueryOptions } from '@/features/need-requests';
import { toFaDigits } from '@/features/need-requests/utils/needRequestFormatters';
import { CommandPalette, type CommandPaletteItem } from '@/shared/components/CommandPalette';
import { useResolvedTheme } from '@/shared/hooks/useResolvedTheme';
import { MainLayout, type TopNavItem } from '@/shared/layouts/MainLayout';
import { useUiStore } from '@/shared/stores/uiStore';

export function AppShell() {
  const { t, i18n } = useTranslation('common');
  const navigate = useNavigate();
  const location = useLocation();
  const logoutMutation = useLogoutMutation();
  const resolvedTheme = useResolvedTheme();
  const cycleThemeMode = useUiStore((state) => state.cycleThemeMode);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  const sessionQuery = useQuery(sessionQueryOptions);
  const user = sessionQuery.data ?? null;
  const isAdmin = isAdminUser(user);
  const dossiersQuery = useQuery({
    ...needRequestsListQueryOptions,
    enabled: Boolean(user),
  });
  const dossiers = useMemo(() => dossiersQuery.data ?? [], [dossiersQuery.data]);
  const isFa = i18n.language === 'fa';

  const pendingCount = useMemo(
    () => dossiers.filter((d) => canUserActOnDossier(d, user).allowed).length,
    [dossiers, user],
  );

  const overdueAlerts = useMemo(
    () =>
      dossiers
        .filter((d) => d.reviewDeadline.isOverdue)
        .map((d) => ({
          id: d.id,
          trackingCode: d.trackingCode,
          title: d.title,
          onClick: () => void navigate(`/need-requests/${d.id}`),
        })),
    [dossiers, navigate],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isCartableActive =
    location.pathname === '/' ||
    (location.pathname.startsWith('/need-requests/') &&
      location.pathname !== '/need-requests/new' &&
      location.pathname !== '/need-requests/database');

  const navItems: TopNavItem[] = useMemo(
    () => [
      {
        key: '/',
        label: t('nav.cartableShort'),
        icon: <InboxOutlined />,
        isActive: isCartableActive,
        badge: pendingCount > 0 ? (isFa ? toFaDigits(pendingCount) : pendingCount) : undefined,
        badgeAriaLabel:
          pendingCount > 0
            ? t('nav.pendingBadgeAria', {
                count: isFa ? toFaDigits(pendingCount) : String(pendingCount),
              })
            : undefined,
      },
      {
        key: '/need-requests/database',
        label: t('nav.databaseShort'),
        icon: <DatabaseOutlined />,
        isActive: location.pathname === '/need-requests/database',
      },
      ...(isAdmin
        ? [
            {
              key: '/users',
              label: t('nav.userManagement'),
              icon: <TeamOutlined />,
              isActive: location.pathname.startsWith('/users'),
            },
            {
              key: '/master-data',
              label: t('nav.masterData'),
              icon: <AppstoreOutlined />,
              isActive: location.pathname.startsWith('/master-data'),
            },
          ]
        : []),
      {
        key: '/reports',
        label: t('nav.reports'),
        icon: <BarChartOutlined />,
        disabled: true,
        soonLabel: t('nav.soonPhase2'),
        title: t('nav.reportsSoonTitle'),
      },
    ],
    [isAdmin, isCartableActive, isFa, location.pathname, pendingCount, t],
  );

  const commandPaletteItems: CommandPaletteItem[] = useMemo(() => {
    const dossierItems: CommandPaletteItem[] = dossiers.map((d) => ({
      id: `dossier-${d.id}`,
      title: d.title,
      subtitle: `${d.trackingCode} · ${t('nav.commandStage', {
        stage: isFa ? toFaDigits(d.currentStage) : String(d.currentStage),
      })}`,
      keywords: `${d.trackingCode} ${d.applicantUnitId}`,
      icon: <FileTextOutlined />,
      onSelect: () => void navigate(`/need-requests/${d.id}`),
    }));

    const commandItems: CommandPaletteItem[] = [
      {
        id: 'cmd-cartable',
        title: t('nav.commandGoCartable'),
        subtitle: t('nav.commandGroupCommand'),
        icon: <InboxOutlined />,
        onSelect: () => void navigate('/'),
      },
      ...(user?.roleCode === 'ROLE_APPLICANT_UNIT'
        ? [
            {
              id: 'cmd-create',
              title: t('nav.commandCreateNeed'),
              subtitle: t('nav.commandGroupCommand'),
              icon: <PlusOutlined />,
              onSelect: () => void navigate('/need-requests/new'),
            },
          ]
        : []),
      {
        id: 'cmd-database',
        title: t('nav.commandGoDatabase'),
        subtitle: t('nav.commandGroupCommand'),
        icon: <DatabaseOutlined />,
        onSelect: () => void navigate('/need-requests/database'),
      },
      {
        id: 'cmd-docs',
        title: t('nav.commandGoDocs'),
        subtitle: t('nav.commandGroupCommand'),
        icon: <FolderOpenOutlined />,
        onSelect: () => void navigate('/documents'),
      },
      ...(isAdmin
        ? [
            {
              id: 'cmd-user-register',
              title: t('nav.userManagement'),
              subtitle: t('nav.commandGroupCommand'),
              icon: <UserAddOutlined />,
              onSelect: () => void navigate('/users'),
            },
            {
              id: 'cmd-master-data',
              title: t('nav.commandMasterData'),
              subtitle: t('nav.commandGroupCommand'),
              icon: <AppstoreOutlined />,
              onSelect: () => void navigate('/master-data'),
            },
          ]
        : []),
      {
        id: 'cmd-theme',
        title: resolvedTheme === 'dark' ? t('nav.commandLightMode') : t('nav.commandDarkMode'),
        subtitle: t('nav.commandGroupCommand'),
        icon: resolvedTheme === 'dark' ? <SunOutlined /> : <MoonOutlined />,
        onSelect: cycleThemeMode,
      },
    ];

    return [...dossierItems, ...commandItems];
  }, [cycleThemeMode, dossiers, isAdmin, isFa, navigate, resolvedTheme, t, user?.roleCode]);

  const handleLogout = () => {
    void logoutMutation.mutateAsync().finally(() => {
      void navigate('/login', { replace: true });
    });
  };

  return (
    <>
      <MainLayout
        navItems={navItems}
        onNavSelect={(key) => void navigate(key)}
        onLogout={handleLogout}
        onOpenProfile={() => setProfileOpen(true)}
        onOpenChangePassword={() => setChangePasswordOpen(true)}
        isLoggingOut={logoutMutation.isPending}
        onOpenCommandPalette={() => setPaletteOpen(true)}
        overdueAlerts={overdueAlerts}
        subtitle={t('app.phase1Subtitle')}
        userIdentity={
          user
            ? {
                fullName: user.fullName,
                roleLabel: user.roleLabel,
                rankAndTitle: user.rankAndTitle,
                organizationUnit: user.organizationUnit,
                isGoldAvatar: user.roleCode === 'ROLE_LOGISTICS_CMD',
              }
            : undefined
        }
      >
        <Outlet />
      </MainLayout>

      <CommandPalette
        open={paletteOpen}
        items={commandPaletteItems}
        onClose={() => setPaletteOpen(false)}
      />

      <ProfileModal user={user} open={profileOpen} onClose={() => setProfileOpen(false)} />

      <ChangePasswordModal
        open={changePasswordOpen || Boolean(user?.mustChangePassword)}
        forced={Boolean(user?.mustChangePassword)}
        onClose={() => setChangePasswordOpen(false)}
      />
    </>
  );
}
