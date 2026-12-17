import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { MOCK_SOKAN_USERS } from '@/features/auth';
import { renderWithProviders } from '@/test/renderWithProviders';
import { resetSokanMockStore } from '@/test/handlers';
import { server } from '@/test/server';
import { CartablePage, useRejectionAlarmStore } from '@/features/cartable';
import { INITIAL_NEED_REQUEST_DOSSIERS } from '../data/mockNeedRequests';
import { NeedRequestDecisionPage } from '../pages/NeedRequestDecisionPage';
import {
  createNeedRequestSchema,
  resubmitNeedRequestInputSchema,
  type StageSubmission,
} from '../schemas/needRequestSchemas';
import {
  buildTrackingCode,
  canUserActOnDossier,
  getJalaliIntervalInfo,
  isDossierInUserApprovedTab,
  isDossierInUserReturnedTab,
  rialToPersianWords,
} from '../utils/needRequestFormatters';

describe('needRequests domain utilities (v2.0 contract)', () => {
  it('builds deterministic tracking codes matching {PURCHASE}-{SUPPLIER}-{YY}-{DOMAIN}-{SEQ6}', () => {
    expect(
      buildTrackingCode({
        purchaseType: 'DOMESTIC',
        domesticSupplierType: 'PRIVATE_COMPANY',
        requestDomainId: 'اشراف اطلاعاتی',
        seqNumber: 1,
        jalaliYear: 1405,
      }),
    ).toBe('DOM-PRV-05-D01-000001');

    expect(
      buildTrackingCode({
        purchaseType: 'FOREIGN',
        domesticSupplierType: 'INDUSTRY',
        requestDomainId: 'پدافند هوایی',
        seqNumber: 3,
        jalaliYear: 1405,
      }),
    ).toBe('FOR-IND-05-D03-000003');

    expect(
      buildTrackingCode({
        purchaseType: 'DOMESTIC',
        domesticSupplierType: 'OTHER',
        requestDomainId: 'موشکی',
        seqNumber: 4,
        jalaliYear: 1405,
      }),
    ).toBe('DOM-OTH-05-D02-000004');

    expect(
      buildTrackingCode({
        purchaseType: 'FOREIGN',
        domesticSupplierType: 'FOREIGN_SUPPLIER',
        requestDomainId: 'جنگال',
        seqNumber: 5,
        jalaliYear: 1405,
      }),
    ).toBe('FOR-FGN-05-D04-000005');
  });

  it('accepts supplier types only when they match the purchase type', () => {
    const base = {
      title: 'عنوان تست درخواست',
      applicantUnitId: 'یگان ۱',
      requestDomainId: 'اشراف اطلاعاتی',
      urgency: 'NORMAL' as const,
      discoveryChannel: 'EXHIBITION' as const,
      requiredDate: '1406-01-01',
      targetUtilizationLocation: 'یگان ۱',
      initialDescription: 'شرح اولیه محصول تست',
      necessity: 'ضرورت تست درخواست',
      approvalAuthorityLevel: 'LOGISTICS_DEPUTY' as const,
      items: [{ name: 'قلم تست', quantity: 1, unit: 'PIECE' as const }],
    };

    expect(
      createNeedRequestSchema.safeParse({
        ...base,
        purchaseType: 'DOMESTIC',
        domesticSupplierType: 'OTHER',
      }).success,
    ).toBe(true);
    expect(
      createNeedRequestSchema.safeParse({
        ...base,
        purchaseType: 'FOREIGN',
        domesticSupplierType: 'FOREIGN_SUPPLIER',
      }).success,
    ).toBe(true);
    expect(
      createNeedRequestSchema.safeParse({
        ...base,
        purchaseType: 'FOREIGN',
        domesticSupplierType: 'INDUSTRY',
      }).success,
    ).toBe(false);
    expect(
      createNeedRequestSchema.safeParse({
        ...base,
        purchaseType: 'DOMESTIC',
        domesticSupplierType: 'FOREIGN_SUPPLIER',
      }).success,
    ).toBe(false);
    expect(
      resubmitNeedRequestInputSchema.safeParse({
        ...base,
        purchaseType: 'FOREIGN',
        domesticSupplierType: 'PRIVATE_COMPANY',
        lockVersion: 2,
      }).success,
    ).toBe(false);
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

  it('keeps a dossier in only the tab of the reviewer latest decision', () => {
    const evalMgr = MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_OPS_EVAL_MGR')!;
    const other = MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_OPS_COMPLIANCE_MGR')!;
    const actorOf = (user: (typeof MOCK_SOKAN_USERS)[number]): StageSubmission['actor'] => ({
      userId: user.userId,
      fullName: user.fullName,
      rankAndTitle: user.rankAndTitle,
      roleCode: user.roleCode,
      roleLabel: user.roleLabel,
    });
    const submission = (
      user: (typeof MOCK_SOKAN_USERS)[number],
      decision: StageSubmission['decision'],
      revision: number,
    ): StageSubmission => ({
      id: `${user.userId}-${decision}-${revision}`,
      stage: 'EVALUATION_PRIORITIZATION',
      revision,
      decision,
      payload: {},
      actor: actorOf(user),
      signedAt: '۱۴۰۵/۰۹/۲۶',
    });
    const dossier = (submissions: StageSubmission[]) => ({
      status: 'IN_PROGRESS' as const,
      currentStage: 'OPERATIONAL_COMPLIANCE' as const,
      createdByUserId: 'usr-req-01',
      submissions,
    });

    const approvedAfterReturn = dossier([
      submission(evalMgr, 'RETURN', 1),
      submission(evalMgr, 'APPROVE', 2),
    ]);
    expect(isDossierInUserApprovedTab(approvedAfterReturn, evalMgr)).toBe(true);
    expect(isDossierInUserReturnedTab(approvedAfterReturn, evalMgr)).toBe(false);

    const higherRevisionApprove = dossier([
      submission(evalMgr, 'APPROVE', 2),
      submission(evalMgr, 'RETURN', 1),
    ]);
    expect(isDossierInUserApprovedTab(higherRevisionApprove, evalMgr)).toBe(true);
    expect(isDossierInUserReturnedTab(higherRevisionApprove, evalMgr)).toBe(false);

    const returnedAgain = dossier([
      submission(evalMgr, 'APPROVE', 1),
      submission(evalMgr, 'RETURN', 2),
    ]);
    expect(isDossierInUserApprovedTab(returnedAgain, evalMgr)).toBe(false);
    expect(isDossierInUserReturnedTab(returnedAgain, evalMgr)).toBe(true);

    const rejectedAfterReturn = dossier([
      submission(evalMgr, 'RETURN', 1),
      submission(evalMgr, 'REJECT', 2),
    ]);
    expect(isDossierInUserApprovedTab(rejectedAfterReturn, evalMgr)).toBe(false);
    expect(isDossierInUserReturnedTab(rejectedAfterReturn, evalMgr)).toBe(true);

    const stillReturned = dossier([
      submission(evalMgr, 'RETURN', 1),
      submission(other, 'APPROVE', 1),
    ]);
    expect(isDossierInUserReturnedTab(stillReturned, evalMgr)).toBe(true);
    expect(isDossierInUserApprovedTab(stillReturned, evalMgr)).toBe(false);

    const applicant = MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_APPLICANT_UNIT')!;
    const applicantReturned = {
      status: 'RETURNED' as const,
      currentStage: 'NEED_REGISTRATION' as const,
      createdByUserId: applicant.userId,
      submissions: [submission(evalMgr, 'RETURN', 1), submission(evalMgr, 'APPROVE', 2)],
    };
    expect(isDossierInUserReturnedTab(applicantReturned, applicant)).toBe(true);
    expect(isDossierInUserApprovedTab(applicantReturned, applicant)).toBe(false);

    const applicantRejected = {
      status: 'REJECTED' as const,
      currentStage: 'EVALUATION_PRIORITIZATION' as const,
      createdByUserId: applicant.userId,
      submissions: [submission(evalMgr, 'REJECT', 1)],
    };
    expect(isDossierInUserReturnedTab(applicantRejected, applicant)).toBe(true);
    expect(isDossierInUserApprovedTab(applicantRejected, applicant)).toBe(false);
  });
});

describe('CartablePage & NeedRequestDecisionPage', () => {
  beforeEach(() => {
    resetSokanMockStore();
    useRejectionAlarmStore.getState().reset();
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

  it('shows a red rejection count on the applicant related section and keeps the dossier closed', async () => {
    const applicant = MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_APPLICANT_UNIT')!;
    const [first, ...rest] = INITIAL_NEED_REQUEST_DOSSIERS;
    server.use(
      http.get('/api/v1/auth/me', () => HttpResponse.json(applicant)),
      http.get('/api/v1/need-requests', () =>
        HttpResponse.json(first ? [{ ...first, status: 'REJECTED' }, ...rest] : rest),
      ),
    );

    const user = userEvent.setup();
    renderWithProviders(<CartablePage />, { locale: 'fa' });

    expect(
      await screen.findByRole('button', {
        name: 'پرونده‌های فعال، ۱ عدم تأیید در درخواست‌های مرتبط با واحد من',
      }),
    ).toBeInTheDocument();
    const relatedTab = screen.getByRole('button', {
      name: 'درخواست‌های مرتبط با واحد من، ۱ عدم تأیید',
    });

    await user.click(relatedTab);

    expect(screen.getAllByText('عدم تأیید').length).toBeGreaterThan(0);
    expect(screen.queryByText('برگشت برای اصلاح')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'اصلاح درخواست' })).not.toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'اعلان عدم تأیید' })).toBeInTheDocument();

    await user.click(screen.getByRole('option', { name: /DOM-PRV-05-D01-000001/ }));

    expect(screen.queryByRole('status', { name: 'اعلان عدم تأیید' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /پرونده‌های فعال، .*عدم تأیید/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'درخواست‌های مرتبط با واحد من، ۱ عدم تأیید' }),
    ).not.toBeInTheDocument();

    const filters = screen.getByRole('group', { name: 'فیلتر پرونده‌ها' });
    await user.click(within(filters).getByRole('button', { name: 'برگشتی / عدم تأیید' }));
    expect(screen.getAllByText('DOM-PRV-05-D01-000001').length).toBeGreaterThan(0);
    expect(screen.getAllByText('عدم تأیید').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: 'اصلاح درخواست' })).not.toBeInTheDocument();
  });

  it('does not show the rejection alarm to roles other than the applicant unit', async () => {
    const evalMgr = MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_OPS_EVAL_MGR')!;
    const [first, ...rest] = INITIAL_NEED_REQUEST_DOSSIERS;
    server.use(
      http.get('/api/v1/auth/me', () => HttpResponse.json(evalMgr)),
      http.get('/api/v1/need-requests', () =>
        HttpResponse.json(first ? [{ ...first, status: 'REJECTED' }, ...rest] : rest),
      ),
    );

    renderWithProviders(<CartablePage />, { locale: 'fa' });

    expect(await screen.findByRole('button', { name: 'در انتظار اقدام' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'برگشتی / عدم تأیید' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /پرونده‌های فعال، .*عدم تأیید/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'درخواست‌های مرتبط با واحد من' }),
    ).not.toBeInTheDocument();
  });

  it('moves an approved return out of the returned tab for the same reviewer', async () => {
    const evalMgr = MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_OPS_EVAL_MGR')!;
    const base = INITIAL_NEED_REQUEST_DOSSIERS[0]!;
    const dossier = {
      ...base,
      status: 'IN_PROGRESS' as const,
      currentStage: 'OPERATIONAL_COMPLIANCE' as const,
      submissions: [
        ...base.submissions,
        {
          id: 'sub-eval-return',
          stage: 'EVALUATION_PRIORITIZATION' as const,
          revision: 1,
          decision: 'RETURN' as const,
          payload: {},
          actor: {
            userId: evalMgr.userId,
            fullName: evalMgr.fullName,
            rankAndTitle: evalMgr.rankAndTitle,
            roleCode: evalMgr.roleCode,
            roleLabel: evalMgr.roleLabel,
          },
          signedAt: '۱۴۰۵/۰۹/۲۰',
        },
        {
          id: 'sub-eval-approve',
          stage: 'EVALUATION_PRIORITIZATION' as const,
          revision: 2,
          decision: 'APPROVE' as const,
          payload: {},
          actor: {
            userId: evalMgr.userId,
            fullName: evalMgr.fullName,
            rankAndTitle: evalMgr.rankAndTitle,
            roleCode: evalMgr.roleCode,
            roleLabel: evalMgr.roleLabel,
          },
          signedAt: '۱۴۰۵/۰۹/۲۶',
        },
      ],
    };
    server.use(
      http.get('/api/v1/auth/me', () => HttpResponse.json(evalMgr)),
      http.get('/api/v1/need-requests', () => HttpResponse.json([dossier])),
    );

    const user = userEvent.setup();
    renderWithProviders(<CartablePage />, { locale: 'fa' });
    const filters = await screen.findByRole('group', { name: 'فیلتر پرونده‌ها' });
    await user.click(within(filters).getByRole('button', { name: 'تأییدشده' }));
    expect((await screen.findAllByText(dossier.trackingCode)).length).toBeGreaterThan(0);

    await user.click(within(filters).getByRole('button', { name: 'برگشتی / عدم تأیید' }));
    expect(screen.queryAllByText(dossier.trackingCode)).toHaveLength(0);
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
