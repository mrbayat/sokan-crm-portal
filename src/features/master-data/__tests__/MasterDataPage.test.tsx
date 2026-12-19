import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { server } from '@/test/server';
import { MasterDataPage } from '../pages/MasterDataPage';

describe('MasterDataPage', () => {
  it('renders all 5 master data submenus and opens modal with dynamic fields', async () => {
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

    // Open create modal for supplier types
    await user.click(screen.getByRole('button', { name: /افزودن مورد جدید/i }));
    expect(await screen.findByLabelText('کد اختصاری')).toBeInTheDocument();
    expect(screen.getByLabelText('نوع خرید')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'انصراف' }));

    // Switching to منابع شناسایی hides abbreviation and purchaseType in modal
    await user.click(screen.getByRole('button', { name: 'منابع شناسایی' }));
    await user.click(screen.getByRole('button', { name: /افزودن مورد جدید/i }));
    expect(await screen.findByLabelText('عنوان')).toBeInTheDocument();
    expect(screen.queryByLabelText('کد اختصاری')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('نوع خرید')).not.toBeInTheDocument();
  });

  it('creates a new focus area via modal and POST /api/v1/focus-areas', async () => {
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
    await user.click(screen.getByRole('button', { name: /افزودن مورد جدید/i }));
    await user.type(await screen.findByLabelText('عنوان'), 'اشراف اطلاعاتی');
    await user.type(screen.getByLabelText('کد اختصاری'), 'ISR');

    const submitBtns = screen.getAllByRole('button', { name: /افزودن مورد جدید/i });
    await user.click(submitBtns[submitBtns.length - 1]!);

    await waitFor(() => {
      expect(capturedBody).toEqual({
        name: 'اشراف اطلاعاتی',
        abbreviation: 'ISR',
        status: 'active',
      });
    });
  });
});
