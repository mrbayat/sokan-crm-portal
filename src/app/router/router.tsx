import { createBrowserRouter } from 'react-router';
import { AuthGuard } from '@/features/auth';
import { AppShell } from './AppShell';
import { NotFoundPage } from './NotFoundPage';
import { RouteErrorFallback } from './RouteErrorFallback';

export const router = createBrowserRouter([
  {
    path: '/login',
    ErrorBoundary: RouteErrorFallback,
    lazy: async () => {
      const { LoginPage } = await import('@/features/auth');
      return { Component: LoginPage };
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
    ],
  },
  {
    path: '*',
    Component: NotFoundPage,
  },
]);
