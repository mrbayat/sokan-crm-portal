import { screen } from '@testing-library/react';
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
    const applicant = MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_APPLICANT_UNIT')!;
    const evalMgr = MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_OPS_EVAL_MGR')!;

    expect(
      canUserActOnDossier(
        { currentStage: 'EVALUATION_PRIORITIZATION', createdByUserId: applicant.userId },
        applicant,
      ).allowed,
    ).toBe(false);

    expect(
      canUserActOnDossier(
        { currentStage: 'EVALUATION_PRIORITIZATION', createdByUserId: applicant.userId },
        evalMgr,
      ).allowed,
    ).toBe(true);

    expect(
      canUserActOnDossier(
        { currentStage: 'EVALUATION_PRIORITIZATION', createdByUserId: evalMgr.userId },
        evalMgr,
      ).allowed,
    ).toBe(false);
  });
});

describe('CartablePage & NeedRequestDecisionPage', () => {
  beforeEach(() => {
    resetSokanMockStore();
  });

  it('renders cartable KPI cards and dossiers from MSW API', async () => {
    const applicant = MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_APPLICANT_UNIT')!;
    server.use(http.get('/api/v1/auth/me', () => HttpResponse.json(applicant)));

    const user = userEvent.setup();
    renderWithProviders(<CartablePage />, { locale: 'fa' });

    expect(await screen.findByText('ثبت درخواست نیاز جدید')).toBeInTheDocument();
    // Default filter is awaitingMe — click related to view unit's submitted dossiers
    await user.click(screen.getByRole('button', { name: 'درخواست‌های مرتبط با واحد من' }));
    const matches = await screen.findAllByText('DOM-PRV-05-D01-000001');
    expect(matches.length).toBeGreaterThanOrEqual(1);
  });

  it('renders Stage 8 technical liaison form for logistics role on NeedRequestDecisionPage', async () => {
    const logisticsUser = MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_LOGISTICS_DEP')!;
    server.use(http.get('/api/v1/auth/me', () => HttpResponse.json(logisticsUser)));

    renderWithProviders(
      <Routes>
        <Route path="/need-requests/:id" element={<NeedRequestDecisionPage />} />
      </Routes>,
      { locale: 'fa', initialEntries: ['/need-requests/d-105'] },
    );

    const matches = await screen.findAllByText('FOR-PRV-05-D04-000005');
    expect(matches.length).toBeGreaterThanOrEqual(1);
    expect(await screen.findByText('بررسی فنی تخصصی معاونت آماد')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ثبت نظریه و ارجاع/ })).toBeInTheDocument();
    expect(screen.queryByText(/بارگذاری مدارک تکمیلی/)).toBeNull();
  });

  it('renders empty state when dossier is not found (404)', async () => {
    const opsUser = MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_OPS_EVAL_MGR')!;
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
