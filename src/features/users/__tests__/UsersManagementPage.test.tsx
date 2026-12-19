import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { server } from '@/test/server';
import { UsersManagementPage } from '../pages/UsersManagementPage';

const MOCK_USERS_LIST = {
  items: [
    {
      id: 'u-admin-1',
      username: 'sokan',
      firstName: 'مدیر',
      lastName: 'سیستم',
      status: 'active',
      role: 'admin',
      createdAt: '2026-12-10T07:00:00.000Z',
      createdBy: 'u-admin-1',
      lastLoginAt: '2026-12-19T10:00:00.000Z',
      lastLogoutAt: null,
      mustChangePassword: false,
      editedAt: null,
      editedBy: null,
      employee: null,
    },
    {
      id: 'u-emp-1',
      username: 'ali.rezaei',
      firstName: 'علی',
      lastName: 'رضایی',
      status: 'active',
      role: 'employee',
      createdAt: '2026-12-12T08:00:00.000Z',
      createdBy: 'u-admin-1',
      lastLoginAt: null,
      lastLogoutAt: null,
      mustChangePassword: false,
      editedAt: null,
      editedBy: null,
      employee: {
        signatureFileId: 'file-1',
        unitId: 'unit-1',
        registrationAccess: true,
        subUnits: [],
      },
    },
  ],
  page: 1,
  pageSize: 20,
  total: 2,
};

describe('UsersManagementPage', () => {
  it('renders users list, separates admins vs employees, and opens detail drawer', async () => {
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
      http.get('/api/v1/users', () => HttpResponse.json(MOCK_USERS_LIST)),
    );

    renderWithProviders(<UsersManagementPage />);
    const user = userEvent.setup();

    expect(await screen.findByText('@sokan')).toBeInTheDocument();
    expect(screen.getByText('@ali.rezaei')).toBeInTheDocument();

    // Filter by employee role
    await user.click(screen.getByText(/کارمند \(1\)/));
    expect(screen.queryByText('@sokan')).not.toBeInTheDocument();
    expect(screen.getByText('@ali.rezaei')).toBeInTheDocument();

    // Open detail drawer for employee
    const viewButtons = screen.getAllByRole('button', { name: 'مشاهده جزئیات' });
    await user.click(viewButtons[0]!);
    expect(await screen.findByText('جزئیات کاربر')).toBeInTheDocument();
    expect(screen.getByText('اطلاعات سازمانی کارمند')).toBeInTheDocument();
  });

  it('deactivates an active user via POST /api/v1/users/:id/deactivate', async () => {
    let deactivatedId: string | null = null;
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
      http.get('/api/v1/users', () => HttpResponse.json(MOCK_USERS_LIST)),
      http.post('/api/v1/users/:id/deactivate', ({ params }) => {
        deactivatedId = String(params.id);
        return HttpResponse.json({
          ...MOCK_USERS_LIST.items[1],
          status: 'inactive',
        });
      }),
    );

    renderWithProviders(<UsersManagementPage />);
    const user = userEvent.setup();

    expect(await screen.findByText('@ali.rezaei')).toBeInTheDocument();
    const deactivateButtons = screen.getAllByRole('button', { name: 'غیرفعال‌سازی' });
    // Second button is for ali.rezaei (first is disabled for self)
    await user.click(deactivateButtons[1]!);
    expect(
      await screen.findByText('آیا از غیرفعال‌سازی این کاربر مطمئن هستید؟'),
    ).toBeInTheDocument();
    const allDeactivateBtns = screen.getAllByRole('button', { name: 'غیرفعال‌سازی' });
    await user.click(allDeactivateBtns[allDeactivateBtns.length - 1]!);

    await waitFor(() => {
      expect(deactivatedId).toBe('u-emp-1');
    });
  });

  it('resets a user password via POST /api/v1/users/:id/password', async () => {
    let capturedNewPassword: string | null = null;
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
      http.get('/api/v1/users', () => HttpResponse.json(MOCK_USERS_LIST)),
      http.post('/api/v1/users/:id/password', async ({ request }) => {
        const body = (await request.json()) as { newPassword: string };
        capturedNewPassword = body.newPassword;
        return HttpResponse.json({
          ...MOCK_USERS_LIST.items[1],
          mustChangePassword: true,
        });
      }),
    );

    renderWithProviders(<UsersManagementPage />);
    const user = userEvent.setup();

    expect(await screen.findByText('@ali.rezaei')).toBeInTheDocument();
    const resetButtons = screen.getAllByRole('button', { name: 'بازنشانی رمز عبور' });
    await user.click(resetButtons[1]!);

    await user.type(await screen.findByLabelText('رمز عبور موقت جدید'), 'TempPass123');
    const modalButtons = screen.getAllByRole('button', { name: 'بازنشانی رمز عبور' });
    await user.click(modalButtons[modalButtons.length - 1]!);

    await waitFor(() => {
      expect(capturedNewPassword).toBe('TempPass123');
    });
  });

  it('sends server-side search query params (firstName, page, pageSize) to GET /api/v1/users', async () => {
    const seenUrls: string[] = [];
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
      http.get('/api/v1/users', ({ request }) => {
        seenUrls.push(request.url);
        return HttpResponse.json(MOCK_USERS_LIST);
      }),
    );

    renderWithProviders(<UsersManagementPage />);
    const user = userEvent.setup();

    expect(await screen.findByText('@ali.rezaei')).toBeInTheDocument();
    const searchInput = screen.getByPlaceholderText('جستجو در نام (شامل)...');
    await user.type(searchInput, 'علی{Enter}');

    await waitFor(() => {
      expect(seenUrls.some((u) => u.includes('firstName=') && u.includes('page=1'))).toBe(true);
    });
  });
});
