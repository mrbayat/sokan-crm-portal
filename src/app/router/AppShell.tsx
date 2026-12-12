import {
  DatabaseOutlined,
  FolderOpenOutlined,
  InboxOutlined,
  PlusCircleOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Badge, type MenuProps } from 'antd';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { sessionQueryOptions, useLogoutMutation } from '@/features/auth';
import { canUserActOnDossier, needRequestsListQueryOptions } from '@/features/need-requests';
import { toFaDigits } from '@/features/need-requests/utils/needRequestFormatters';
import { MainLayout } from '@/shared/layouts/MainLayout';

export function AppShell() {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const location = useLocation();
  const logoutMutation = useLogoutMutation();

  const sessionQuery = useQuery(sessionQueryOptions);
  const dossiersQuery = useQuery(needRequestsListQueryOptions);

  const user = sessionQuery.data ?? null;
  const dossiers = useMemo(() => dossiersQuery.data ?? [], [dossiersQuery.data]);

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

  const menuItems: NonNullable<MenuProps['items']> = useMemo(
    () => [
      {
        type: 'group',
        label: t('nav.groupWorkspace'),
        children: [
          {
            key: '/',
            icon: <InboxOutlined />,
            label: (
              <span className="flex items-center justify-between gap-2">
                <span>{t('nav.cartable')}</span>
                {pendingCount > 0 ? (
                  <Badge count={toFaDigits(pendingCount)} color="var(--app-accent)" />
                ) : null}
              </span>
            ),
          },
        ],
      },
      {
        type: 'group',
        label: t('nav.groupNeeds'),
        children: [
          ...(user?.roleCode === 'ROLE_APPLICANT_UNIT'
            ? [
                {
                  key: '/need-requests/new',
                  icon: <PlusCircleOutlined />,
                  label: t('nav.createNeedRequest'),
                },
              ]
            : []),
          {
            key: '/need-requests/database',
            icon: <DatabaseOutlined />,
            label: t('nav.database'),
          },
        ],
      },
      {
        type: 'group',
        label: t('nav.groupDocs'),
        children: [
          {
            key: '/documents',
            icon: <FolderOpenOutlined />,
            label: t('nav.documentsCenter'),
          },
        ],
      },
    ],
    [pendingCount, t, user?.roleCode],
  );

  const breadcrumbTitle = useMemo(() => {
    if (location.pathname === '/need-requests/new') return t('needRequests.createTitle');
    if (location.pathname === '/need-requests/database') return t('needRequests.databaseTitle');
    if (location.pathname === '/documents') return t('needRequests.docsCenterTitle');
    if (location.pathname.startsWith('/need-requests/')) {
      const id = location.pathname.split('/')[2];
      const active = dossiers.find((d) => d.id === id);
      return active
        ? `${t('needRequests.decisionTitle')} · ${active.trackingCode}`
        : t('needRequests.decisionTitle');
    }
    return t('needRequests.cartableTitle');
  }, [dossiers, location.pathname, t]);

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
      breadcrumbTitle={breadcrumbTitle}
      overdueAlerts={overdueAlerts}
      userIdentity={
        user
          ? {
              fullName: user.fullName,
              roleLabel: user.roleLabel,
              rankAndTitle: user.rankAndTitle,
              organizationUnit: user.organizationUnit,
            }
          : undefined
      }
    >
      <Outlet />
    </MainLayout>
  );
}
