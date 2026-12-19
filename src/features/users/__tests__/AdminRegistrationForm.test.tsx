import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import type * as EnvModule from '@/app/config/env';
import { renderWithProviders } from '@/test/renderWithProviders';
import { server } from '@/test/server';
import { AdminRegistrationForm } from '../components/AdminRegistrationForm';

// Under Vitest import.meta.env.DEV is true, so isMocksEnabled follows the
// developer's local .env (VITE_ENABLE_MOCKS) and is true in CI, where there is
// no .env; registerAdminUser then answers from memory and never calls the API.
// These tests check the real HTTP call (intercepted by MSW), so pin it off.
vi.mock('@/app/config/env', async (importOriginal) => ({
  ...(await importOriginal<typeof EnvModule>()),
  isMocksEnabled: false,
}));

describe('AdminRegistrationForm', () => {
  it('submits valid admin payload to POST /api/v1/users/admins', async () => {
    let capturedBody: Record<string, unknown> | null = null;
    server.use(
      http.post('/api/v1/users/admins', async ({ request }) => {
        capturedBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          {
            id: 'usr-admin-1',
            username: capturedBody.username,
            firstName: capturedBody.firstName,
            lastName: capturedBody.lastName,
            status: 'active',
            role: 'admin',
          },
          { status: 201 },
        );
      }),
    );

    renderWithProviders(<AdminRegistrationForm />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('نام کاربری'), 'admin.ali');
    await user.type(screen.getByLabelText('رمز عبور'), 'AdminPass123');
    await user.type(screen.getByLabelText('نام'), 'علی');
    await user.type(screen.getByLabelText('نام خانوادگی'), 'رضایی');
    await user.click(screen.getByRole('button', { name: 'ثبت مدیر سیستم' }));

    await waitFor(() => {
      expect(capturedBody).toEqual({
        username: 'admin.ali',
        password: 'AdminPass123',
        firstName: 'علی',
        lastName: 'رضایی',
      });
    });
  });

  it('validates password policy without calling API', async () => {
    renderWithProviders(<AdminRegistrationForm />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('نام کاربری'), 'admin.ali');
    await user.type(screen.getByLabelText('رمز عبور'), 'onlyletters');
    await user.type(screen.getByLabelText('نام'), 'علی');
    await user.type(screen.getByLabelText('نام خانوادگی'), 'رضایی');
    await user.click(screen.getByRole('button', { name: 'ثبت مدیر سیستم' }));

    expect(
      await screen.findByText('رمز عبور باید حداقل شامل یک حرف انگلیسی و یک عدد باشد.'),
    ).toBeInTheDocument();
  });
});
