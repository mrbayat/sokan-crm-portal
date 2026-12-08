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
          const { DashboardPage } = await import('@/features/dashboard');
          return { Component: DashboardPage };
        },
      },
    ],
  },
  {
    path: '*',
    Component: NotFoundPage,
  },
]);
