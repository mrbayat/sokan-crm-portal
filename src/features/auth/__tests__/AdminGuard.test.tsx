import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { server } from '@/test/server';
import { AdminGuard } from '../components/AdminGuard';
import { authUserSchema } from '../schemas/authSchemas';
import { clearStoredAuthUser, loadStoredAuthUser, saveStoredAuthUser } from '../utils/authStorage';

describe('AdminGuard & authStorage', () => {
  it('blocks non-admin employee with 403 Forbidden', async () => {
    server.use(
      http.get('/api/v1/auth/me', () =>
        HttpResponse.json({
          id: 'u-emp-1',
          username: 'req.karimi',
          firstName: 'مهدی',
          lastName: 'کریمی',
          role: 'employee',
        }),
      ),
    );

    renderWithProviders(
      <AdminGuard>
        <div>Secret Admin Panel</div>
      </AdminGuard>,
    );

    expect(
      await screen.findByText('دسترسی به این بخش فقط برای مدیران سیستم مجاز است.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Secret Admin Panel')).not.toBeInTheDocument();
  });

  it('renders protected children for admin role', async () => {
    server.use(
      http.get('/api/v1/auth/me', () =>
        HttpResponse.json({
          id: 'u-admin-1',
          username: 'sokan',
          firstName: 'مدیر',
          lastName: 'سیستم',
          role: 'admin',
        }),
      ),
    );

    renderWithProviders(
      <AdminGuard>
        <div>Secret Admin Panel</div>
      </AdminGuard>,
    );

    expect(await screen.findByText('Secret Admin Panel')).toBeInTheDocument();
  });

  it('persists and clears validated /auth/me user in localStorage', () => {
    const user = authUserSchema.parse({
      id: 'u-admin-1',
      username: 'sokan',
      firstName: 'مدیر',
      lastName: 'سیستم',
      role: 'admin',
    });

    saveStoredAuthUser(user);
    expect(loadStoredAuthUser()?.role).toBe('admin');
    expect(loadStoredAuthUser()?.username).toBe('sokan');

    clearStoredAuthUser();
    expect(loadStoredAuthUser()).toBeNull();
  });
});
