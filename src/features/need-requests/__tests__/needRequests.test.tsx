import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { MOCK_SOKAN_USERS } from '@/features/auth';
import { renderWithProviders } from '@/test/renderWithProviders';
import { resetSokanMockStore } from '@/test/handlers';
import { server } from '@/test/server';
import { CartablePage } from '@/features/cartable';
import { NeedRequestDecisionPage } from '../pages/NeedRequestDecisionPage';
import {
  buildTrackingCode,
  canUserActOnDossier,
  getJalaliIntervalInfo,
  rialToPersianWords,
} from '../utils/needRequestFormatters';

describe('needRequests domain utilities (v2.0 contract)', () => {
  it('builds deterministic tracking codes matching {PURCHASE}-{SUPPLIER}-{YY}-{DOMAIN}-{SEQ6}', () => {
    expect(
      buildTrackingCode({
        purchaseType: 'DOMESTIC',
        domesticSupplierType: 'PRIVATE_COMPANY',
        requestDomainId: 'حوزه ۱',
        seqNumber: 1,
        jalaliYear: 1405,
      }),
    ).toBe('DOM-PRV-05-D01-000001');

    expect(
      buildTrackingCode({
        purchaseType: 'FOREIGN',
        domesticSupplierType: 'INDUSTRY',
        requestDomainId: 'حوزه ۳',
        seqNumber: 3,
        jalaliYear: 1405,
      }),
    ).toBe('FOR-IND-05-D03-000003');
  });

  it('computes month-only Jalali intervals and returns زیر یک ماه under 1 month', () => {
    expect(getJalaliIntervalInfo('1405-10-05')).toEqual({
      valid: true,
      isPast: false,
      text: 'زیر یک ماه',
    });
    expect(getJalaliIntervalInfo('1406-02-19').text).toBe('۵ ماه دیگر');
    expect(getJalaliIntervalInfo('1405-09-01').isPast).toBe(true);
  });

  it('converts Rial amounts to Persian words', () => {
    expect(rialToPersianWords(0)).toBe('صفر ریال');
    expect(rialToPersianWords(5_000_000_000)).toBe('پنج میلیارد ریال');
  });

  it('enforces Separation of Duties (SoD) and stage role checks', () => {
    const applicant = MOCK_SOKAN_USERS[0]!;
    const opsUser = MOCK_SOKAN_USERS[1]!;

    expect(
      canUserActOnDossier(
        { currentStage: 'PRIORITY_EVALUATION', createdByUserId: applicant.userId },
        applicant,
      ).allowed,
    ).toBe(false);

    expect(
      canUserActOnDossier(
        { currentStage: 'PRIORITY_EVALUATION', createdByUserId: applicant.userId },
        opsUser,
      ).allowed,
    ).toBe(true);

    expect(
      canUserActOnDossier(
        { currentStage: 'PRIORITY_EVALUATION', createdByUserId: opsUser.userId },
        opsUser,
      ).allowed,
    ).toBe(false);
  });
});

describe('CartablePage & NeedRequestDecisionPage', () => {
  beforeEach(() => {
    resetSokanMockStore();
  });

  it('renders cartable KPI cards and dossiers from MSW API', async () => {
    const applicant = MOCK_SOKAN_USERS[0]!;
    server.use(http.get('/api/v1/auth/me', () => HttpResponse.json(applicant)));

    renderWithProviders(<CartablePage />, { locale: 'fa' });

    const matches = await screen.findAllByText('DOM-PRV-05-D01-000001');
    expect(matches.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('ثبت درخواست نیاز جدید')).toBeInTheDocument();
  });

  it('allows stage owner to e-sign and advance dossier on NeedRequestDecisionPage', async () => {
    const opsUser = MOCK_SOKAN_USERS[1]!;
    server.use(http.get('/api/v1/auth/me', () => HttpResponse.json(opsUser)));

    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/need-requests/:id" element={<NeedRequestDecisionPage />} />
      </Routes>,
      { locale: 'fa', initialEntries: ['/need-requests/d-101'] },
    );

    const matches = await screen.findAllByText('DOM-PRV-05-D01-000001');
    expect(matches.length).toBeGreaterThanOrEqual(1);

    await user.type(
      screen.getByPlaceholderText('شرح بررسی و تصمیم کارشناسی...'),
      'اولویت عملیاتی تأیید شد.',
    );
    await user.click(screen.getByRole('button', { name: /امضای الکترونیکی و ارسال به گام بعد/ }));

    expect(await screen.findByText('تصویر امضای فرد')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /امضای الکترونیکی و ثبت نهایی/ }));

    await waitFor(() => {
      expect(screen.getByText('فرم اقدام · بررسی عملیاتی نیاز')).toBeInTheDocument();
    });
  });

  it('renders empty state when dossier is not found (404)', async () => {
    const opsUser = MOCK_SOKAN_USERS[1]!;
    server.use(http.get('/api/v1/auth/me', () => HttpResponse.json(opsUser)));

    renderWithProviders(
      <Routes>
        <Route path="/need-requests/:id" element={<NeedRequestDecisionPage />} />
      </Routes>,
      { locale: 'fa', initialEntries: ['/need-requests/missing-id'] },
    );

    expect(await screen.findByText('داده‌ای یافت نشد')).toBeInTheDocument();
  });
});
