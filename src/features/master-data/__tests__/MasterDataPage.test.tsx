import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { server } from '@/test/server';
import { MasterDataPage } from '../pages/MasterDataPage';

describe('MasterDataPage', () => {
  it('renders all 5 master data submenus and switches form fields dynamically', async () => {
    server.use(
      http.get('/api/v1/supplier-types', () => HttpResponse.json({ items: [] })),
      http.get('/api/v1/identification-sources', () => HttpResponse.json({ items: [] })),
      http.get('/api/v1/approval-levels', () => HttpResponse.json({ items: [] })),
      http.get('/api/v1/operating-sites', () => HttpResponse.json({ items: [] })),
      http.get('/api/v1/focus-areas', () => HttpResponse.json({ items: [] })),
    );

    renderWithProviders(<MasterDataPage />);
    const user = userEvent.setup();

    expect(screen.getByRole('button', { name: 'انواع تأمین‌کننده' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'منابع شناسایی' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'سطوح تصویب' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'محل بهره‌برداری' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'حوزه‌ها و محورها' })).toBeInTheDocument();

    // Supplier types has abbreviation and purchaseType
    expect(screen.getByLabelText('کد اختصاری')).toBeInTheDocument();
    expect(screen.getByLabelText('نوع خرید')).toBeInTheDocument();

    // Switching to منابع شناسایی hides abbreviation and purchaseType
    await user.click(screen.getByRole('button', { name: 'منابع شناسایی' }));
    expect(screen.queryByLabelText('کد اختصاری')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('نوع خرید')).not.toBeInTheDocument();

    // Switching to حوزه‌ها و محورها shows abbreviation without purchaseType
    await user.click(screen.getByRole('button', { name: 'حوزه‌ها و محورها' }));
    expect(screen.getByLabelText('کد اختصاری')).toBeInTheDocument();
    expect(screen.queryByLabelText('نوع خرید')).not.toBeInTheDocument();
  });

  it('creates a new focus area via POST /api/v1/focus-areas', async () => {
    let capturedBody: Record<string, unknown> | null = null;
    server.use(
      http.get('/api/v1/supplier-types', () => HttpResponse.json({ items: [] })),
      http.get('/api/v1/focus-areas', () => HttpResponse.json({ items: [] })),
      http.post('/api/v1/focus-areas', async ({ request }) => {
        capturedBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          {
            id: 'fa-1',
            name: capturedBody.name,
            abbreviation: capturedBody.abbreviation,
            status: capturedBody.status ?? 'active',
            createdAt: new Date().toISOString(),
            editedAt: null,
          },
          { status: 201 },
        );
      }),
    );

    renderWithProviders(<MasterDataPage />);
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'حوزه‌ها و محورها' }));
    await user.type(screen.getByLabelText('عنوان'), 'اشراف اطلاعاتی');
    await user.type(screen.getByLabelText('کد اختصاری'), 'ISR');
    await user.click(screen.getByRole('button', { name: /افزودن مورد جدید/i }));

    await waitFor(() => {
      expect(capturedBody).toEqual({
        name: 'اشراف اطلاعاتی',
        abbreviation: 'ISR',
        status: 'active',
      });
    });
  });
});
