import { createBrowserRouter } from 'react-router';
import { AdminGuard, AuthGuard } from '@/features/auth';
import { AppShell } from './AppShell';
import { NotFoundPage } from './NotFoundPage';
import { RouteErrorFallback } from './RouteErrorFallback';

export const router = createBrowserRouter([
  {
    path: '/login',
    ErrorBoundary: RouteErrorFallback,
    lazy: async () => {
      const [{ LoginPage, MOCK_SOKAN_USERS }, { canUserActOnDossier, loadPersistedMockDossiers }] =
        await Promise.all([import('@/features/auth'), import('@/features/need-requests')]);
      const currentDossiers = loadPersistedMockDossiers();
      const pendingCountsByUserId: Record<string, number> = {};
      for (const user of MOCK_SOKAN_USERS) {
        pendingCountsByUserId[user.userId] = currentDossiers.filter(
          (dossier) => canUserActOnDossier(dossier, user).allowed,
        ).length;
      }
      return {
        Component: () => <LoginPage pendingCountsByUserId={pendingCountsByUserId} />,
      };
    },
  },
  {
    path: '/',
    element: (
      <AuthGuard>
        <AppShell />
      </AuthGuard>
    ),
    ErrorBoundary: RouteErrorFallback,
    children: [
      {
        index: true,
        lazy: async () => {
          const { CartablePage } = await import('@/features/cartable');
          return { Component: CartablePage };
        },
      },
      {
        path: 'need-requests/new',
        lazy: async () => {
          const { CreateNeedRequestPage } = await import('@/features/need-requests');
          return { Component: CreateNeedRequestPage };
        },
      },
      {
        path: 'need-requests/database',
        lazy: async () => {
          const { NeedRequestsDatabasePage } = await import('@/features/need-database');
          return { Component: NeedRequestsDatabasePage };
        },
      },
      {
        path: 'need-requests/:id',
        lazy: async () => {
          const { NeedRequestDecisionPage } = await import('@/features/need-requests');
          return { Component: NeedRequestDecisionPage };
        },
      },
      {
        path: 'documents',
        lazy: async () => {
          const { DocumentsCenterPage } = await import('@/features/documents');
          return { Component: DocumentsCenterPage };
        },
      },
      {
        path: 'users',
        lazy: async () => {
          const { UsersManagementPage } = await import('@/features/users');
          return {
            Component: () => (
              <AdminGuard>
                <UsersManagementPage />
              </AdminGuard>
            ),
          };
        },
      },
      {
        path: 'users/register',
        lazy: async () => {
          const { UserRegistrationPage } = await import('@/features/users');
          return {
            Component: () => (
              <AdminGuard>
                <UserRegistrationPage />
              </AdminGuard>
            ),
          };
        },
      },
      {
        path: 'users/:id/edit',
        lazy: async () => {
          const { UserRegistrationPage } = await import('@/features/users');
          return {
            Component: () => (
              <AdminGuard>
                <UserRegistrationPage />
              </AdminGuard>
            ),
          };
        },
      },
      {
        path: 'master-data',
        lazy: async () => {
          const { MasterDataPage } = await import('@/features/master-data');
          return {
            Component: () => (
              <AdminGuard>
                <MasterDataPage />
              </AdminGuard>
            ),
          };
        },
      },
    ],
  },
  {
    path: '*',
    Component: NotFoundPage,
  },
]);
