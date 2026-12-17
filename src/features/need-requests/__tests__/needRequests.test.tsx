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
import { CostEstimateFigures } from '../components/CostEstimateFigures';
import { CreateNeedRequestPage } from '../pages/CreateNeedRequestPage';
import { NeedRequestDecisionPage } from '../pages/NeedRequestDecisionPage';
import { allocationRowSchema } from '../schemas/stageWorkflowSchemas';
import {
  createNeedRequestSchema,
  itemQuantityError,
  needRequestItemSchema,
  resubmitNeedRequestInputSchema,
  saveNeedRequestDraftSchema,
  type NeedRequestDossier,
  type StageSubmission,
} from '../schemas/needRequestSchemas';
import {
  buildCostEstimateView,
  buildTrackingCode,
  canUserActOnDossier,
  getJalaliIntervalInfo,
  hasReachedUserCartable,
  isDossierInUserApprovedTab,
  isDossierInUserReturnedTab,
  previewTrackingCode,
  rialToPersianWords,
} from '../utils/needRequestFormatters';

describe('needRequests domain utilities (v2.0 contract)', () => {
  it('builds deterministic tracking codes matching {PURCHASE}-{SUPPLIER}-{YYYY}-{DOMAIN}-{SEQ6}', () => {
    expect(
      buildTrackingCode({
        purchaseType: 'DOMESTIC',
        domesticSupplierType: 'PRIVATE_COMPANY',
        requestDomainId: 'اشراف اطلاعاتی',
        seqNumber: 1,
        jalaliYear: 1405,
      }),
    ).toBe('DOM-PRV-1405-D01-000001');

    expect(
      buildTrackingCode({
        purchaseType: 'FOREIGN',
        domesticSupplierType: 'INDUSTRY',
        requestDomainId: 'پدافند هوایی',
        seqNumber: 3,
        jalaliYear: 1405,
      }),
    ).toBe('FOR-IND-1405-D03-000003');

    expect(
      buildTrackingCode({
        purchaseType: 'DOMESTIC',
        domesticSupplierType: 'OTHER',
        requestDomainId: 'موشکی',
        seqNumber: 4,
        jalaliYear: 1405,
      }),
    ).toBe('DOM-OTH-1405-D02-000004');

    expect(
      buildTrackingCode({
        purchaseType: 'FOREIGN',
        domesticSupplierType: 'FOREIGN_SUPPLIER',
        requestDomainId: 'جنگال',
        seqNumber: 5,
        jalaliYear: 1405,
      }),
    ).toBe('FOR-FGN-1405-D04-000005');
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
    const matches = await screen.findAllByText('DOM-PRV-1405-D01-000001');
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

    await user.click(screen.getByRole('option', { name: /DOM-PRV-1405-D01-000001/ }));

    expect(screen.queryByRole('status', { name: 'اعلان عدم تأیید' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /پرونده‌های فعال، .*عدم تأیید/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'درخواست‌های مرتبط با واحد من، ۱ عدم تأیید' }),
    ).not.toBeInTheDocument();

    const filters = screen.getByRole('group', { name: 'فیلتر پرونده‌ها' });
    await user.click(within(filters).getByRole('button', { name: 'برگشتی / عدم تأیید' }));
    expect(screen.getAllByText('DOM-PRV-1405-D01-000001').length).toBeGreaterThan(0);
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

    const matches = await screen.findAllByText('FOR-PRV-1405-D04-000005');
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

async function loginAs(roleCode: string) {
  const user = MOCK_SOKAN_USERS.find((item) => item.roleCode === roleCode)!;
  await fetch('/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: user.username, password: user.password }),
  });
  return user;
}

const finalSubmitBody = {
  title: 'عنوان تست درخواست',
  applicantUnitId: 'فرماندهی فنی',
  requestDomainId: 'موشکی',
  urgency: 'NORMAL' as const,
  purchaseType: 'FOREIGN' as const,
  domesticSupplierType: 'FOREIGN_SUPPLIER' as const,
  discoveryChannel: 'EXHIBITION' as const,
  requiredDate: '1406-04-01',
  targetUtilizationLocation: 'ستاد',
  initialDescription: 'شرح اولیه محصول تست',
  necessity: 'ضرورت تست درخواست',
  approvalAuthorityLevel: 'LOGISTICS_DEPUTY' as const,
  estimatedCostRial: 4_500_000,
  items: [
    {
      name: 'کابل',
      quantity: 1.25,
      unit: 'METER' as const,
      unitPriceRial: 2_000_000,
      unitPriceUsd: 40,
    },
    {
      name: 'دستگاه',
      quantity: 2,
      unit: 'DEVICE' as const,
      unitPriceRial: 1_000_000,
      unitPriceUsd: 10,
    },
  ],
  attachments: [],
};

describe('locked phase-1 decisions: quantity, tracking code, draft/cancel, estimate', () => {
  beforeEach(() => {
    resetSokanMockStore();
  });

  it('rejects non-meter fractions and accepts meter quantities up to 3 decimals', () => {
    expect(itemQuantityError('DEVICE', 1.5)).toBe('validation.quantityInteger');
    expect(itemQuantityError('METER', 1.2345)).toBe('validation.quantityDecimalPlaces');
    expect(itemQuantityError('METER', 0)).toBe('validation.quantityPositive');
    expect(itemQuantityError('PIECE', 2)).toBeNull();
    expect(itemQuantityError('METER', 1.25)).toBeNull();

    const piece = needRequestItemSchema.safeParse({ name: 'قلم', quantity: 1.5, unit: 'PIECE' });
    expect(piece.success).toBe(false);
    if (!piece.success) {
      expect(
        piece.error.issues.some((issue) => issue.message === 'validation.quantityInteger'),
      ).toBe(true);
    }
    const meter = needRequestItemSchema.safeParse({ name: 'کابل', quantity: 1.25, unit: 'METER' });
    expect(meter.success).toBe(true);
    const tooFine = needRequestItemSchema.safeParse({
      name: 'کابل',
      quantity: 1.2345,
      unit: 'METER',
    });
    expect(tooFine.success).toBe(false);
    if (!tooFine.success) {
      expect(
        tooFine.error.issues.some((issue) => issue.message === 'validation.quantityDecimalPlaces'),
      ).toBe(true);
    }
    expect(allocationRowSchema.safeParse({ quantity: 1.5, location: 'ستاد' }).success).toBe(false);
    expect(allocationRowSchema.safeParse({ quantity: 2, location: 'ستاد' }).success).toBe(true);
  });

  it('keeps a persisted tracking code when the preview inputs change', () => {
    expect(
      previewTrackingCode({
        persistedCode: 'DOM-PRV-1405-D01-000001',
        purchaseType: 'FOREIGN',
        domesticSupplierType: 'FOREIGN_SUPPLIER',
        requestDomainId: 'موشکی',
        seqNumber: 99,
        jalaliYear: 1406,
      }),
    ).toBe('DOM-PRV-1405-D01-000001');
  });

  it('shows the stored tracking code in the resubmit wizard', async () => {
    const applicant = MOCK_SOKAN_USERS.find((item) => item.roleCode === 'ROLE_APPLICANT_UNIT')!;
    const base = INITIAL_NEED_REQUEST_DOSSIERS[0]!;
    server.use(
      http.get('/api/v1/auth/me', () => HttpResponse.json(applicant)),
      http.get('/api/v1/need-requests/d-101', () =>
        HttpResponse.json({
          ...base,
          status: 'RETURNED',
          currentStage: 'NEED_REGISTRATION',
          purchaseType: 'FOREIGN',
          domesticSupplierType: 'FOREIGN_SUPPLIER',
          trackingCode: 'DOM-PRV-1405-D01-000001',
        }),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<CreateNeedRequestPage />, {
      locale: 'fa',
      initialEntries: ['/need-requests/new?resubmit=d-101'],
    });

    expect(await screen.findByDisplayValue(base.title)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'مرحله بعد' }));
    await user.click(screen.getByRole('button', { name: 'مرحله بعد' }));
    await user.click(screen.getByRole('button', { name: 'مرحله بعد' }));
    expect(screen.getByText('DOM-PRV-1405-D01-000001')).toBeInTheDocument();
    expect(screen.queryByText(/FOR-FGN-1405/)).not.toBeInTheDocument();
  });

  it('saves a partial draft, keeps its code, and submits it once', async () => {
    const applicant = await loginAs('ROLE_APPLICANT_UNIT');
    const evalMgr = MOCK_SOKAN_USERS.find((item) => item.roleCode === 'ROLE_OPS_EVAL_MGR')!;
    const createdRes = await fetch('/api/v1/need-requests/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [], attachments: [] }),
    });
    expect(createdRes.status).toBe(201);
    const created = (await createdRes.json()) as NeedRequestDossier;
    expect(created.status).toBe('DRAFT');
    expect(created.currentStage).toBe('NEED_REGISTRATION');
    expect(created.submissions).toEqual([]);
    expect(created.trackingCode).toMatch(/^DOM-IND-1405-D\d{2}-\d{6}$/);
    expect(hasReachedUserCartable(created, applicant)).toBe(true);
    expect(hasReachedUserCartable(created, evalMgr)).toBe(false);
    expect(canUserActOnDossier(created, evalMgr).allowed).toBe(false);

    const patchedRes = await fetch(`/api/v1/need-requests/${created.id}/draft`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'پیش‌نویس ناقص',
        purchaseType: 'FOREIGN',
        domesticSupplierType: 'FOREIGN_SUPPLIER',
        requestDomainId: 'جنگال',
      }),
    });
    expect(patchedRes.status).toBe(200);
    const patched = (await patchedRes.json()) as NeedRequestDossier;
    expect(patched.trackingCode).toBe(created.trackingCode);
    expect(patched.status).toBe('DRAFT');
    expect(patched.currentStage).toBe('NEED_REGISTRATION');

    const submittedRes = await fetch(`/api/v1/need-requests/${created.id}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(finalSubmitBody),
    });
    expect(submittedRes.status).toBe(200);
    const submitted = (await submittedRes.json()) as NeedRequestDossier;
    expect(submitted.trackingCode).toBe(created.trackingCode);
    expect(submitted.status).toBe('IN_PROGRESS');
    expect(submitted.currentStage).toBe('EVALUATION_PRIORITIZATION');
    expect(submitted.submissions.map((submission) => submission.stage)).toEqual([
      'NEED_REGISTRATION',
    ]);
    expect(submitted.draftPayload).toBeNull();
  });

  it('accepts an empty draft body', () => {
    expect(saveNeedRequestDraftSchema.safeParse({}).success).toBe(true);
    expect(
      saveNeedRequestDraftSchema.safeParse({ title: '', items: [], attachments: [] }).success,
    ).toBe(true);
  });

  it('does not cancel a draft', async () => {
    await loginAs('ROLE_APPLICANT_UNIT');
    const createdRes = await fetch('/api/v1/need-requests/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'برای لغو' }),
    });
    const created = (await createdRes.json()) as NeedRequestDossier;
    const cancelRes = await fetch(`/api/v1/need-requests/${created.id}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'انصراف از نیاز' }),
    });
    expect(cancelRes.status).toBe(409);
    const stillDraft = await fetch(`/api/v1/need-requests/${created.id}`);
    const dossier = (await stillDraft.json()) as NeedRequestDossier;
    expect(dossier.status).toBe('DRAFT');
    expect(dossier.cancelRequest ?? null).toBeNull();
  });

  it('lets the owner request cancellation and the eval manager approve or reject it', async () => {
    await loginAs('ROLE_APPLICANT_UNIT');
    const shortRes = await fetch('/api/v1/need-requests/d-101/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: '  نه  ' }),
    });
    expect(shortRes.status).toBe(422);
    const requestRes = await fetch('/api/v1/need-requests/d-101/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'نیاز منتفی شد' }),
    });
    expect(requestRes.status).toBe(200);
    const pending = (await requestRes.json()) as NeedRequestDossier;
    expect(pending.status).toBe('IN_PROGRESS');
    expect(pending.currentStage).toBe('EVALUATION_PRIORITIZATION');
    expect(pending.cancelRequest?.status).toBe('PENDING');
    expect(pending.cancelRequest?.reason).toBe('نیاز منتفی شد');

    const applicantDecision = await fetch('/api/v1/need-requests/d-101/cancel-decision', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision: 'APPROVE' }),
    });
    expect(applicantDecision.status).toBe(403);

    await loginAs('ROLE_OPS_EVAL_MGR');
    const rejectRes = await fetch('/api/v1/need-requests/d-101/cancel-decision', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision: 'REJECT' }),
    });
    expect(rejectRes.status).toBe(200);
    const rejected = (await rejectRes.json()) as NeedRequestDossier;
    expect(rejected.cancelRequest ?? null).toBeNull();
    expect(rejected.status).toBe('IN_PROGRESS');

    await loginAs('ROLE_APPLICANT_UNIT');
    await fetch('/api/v1/need-requests/d-101/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'لغو پس از رد' }),
    });
    await loginAs('ROLE_OPS_EVAL_MGR');
    const approveRes = await fetch('/api/v1/need-requests/d-101/cancel-decision', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision: 'APPROVE' }),
    });
    expect(approveRes.status).toBe(200);
    const approved = (await approveRes.json()) as NeedRequestDossier;
    expect(approved.status).toBe('ARCHIVED');
    expect(approved.cancelReason).toBe('لغو پس از رد');
    expect(approved.cancelRequest ?? null).toBeNull();
    expect(canUserActOnDossier(approved, MOCK_SOKAN_USERS[1]).allowed).toBe(false);
  });

  it('returns 409 when a later stage has already acted', async () => {
    await loginAs('ROLE_APPLICANT_UNIT');
    const blocked = await fetch('/api/v1/need-requests/d-103/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'دیر شده است' }),
    });
    expect(blocked.status).toBe(409);
  });

  it('does not rebuild the tracking code on resubmit', async () => {
    await loginAs('ROLE_OPS_EVAL_MGR');
    const returnedRes = await fetch(
      '/api/v1/need-requests/d-101/stages/evaluation-prioritization',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          operationalNeedLevel: 'CRITICAL',
          missionImportanceLevel: 'VERY_IMPORTANT',
          evaluationJustification: 'نیاز به اصلاح ثبت',
          answers: { evalQ1: '۱', evalQ2: '۲', evalQ3: '۳', evalQ4: '۴' },
          finalOpinion: 'عودت جهت اصلاح',
          actionResult: 'RETURN_FOR_REVISION',
          lockVersion: 2,
        }),
      },
    );
    expect(returnedRes.status).toBe(200);
    const returned = (await returnedRes.json()) as NeedRequestDossier;
    expect(returned.trackingCode).toBe('DOM-PRV-1405-D01-000001');

    await loginAs('ROLE_APPLICANT_UNIT');
    const resubmitRes = await fetch('/api/v1/need-requests/d-101/resubmit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...finalSubmitBody,
        title: `${returned.title} — اصلاح`,
        lockVersion: returned.lockVersion,
      }),
    });
    expect(resubmitRes.status).toBe(200);
    const resubmitted = (await resubmitRes.json()) as NeedRequestDossier;
    expect(resubmitted.trackingCode).toBe('DOM-PRV-1405-D01-000001');
    expect(resubmitted.purchaseType).toBe('FOREIGN');
  });

  it('shows million rial, thousand USD, and the rate only when both totals exist', () => {
    expect(buildCostEstimateView(5_000_000, 0)).toMatchObject({
      millionRial: 5,
      thousandUsd: null,
      fxRateRialPerUsd: null,
    });
    expect(buildCostEstimateView(0, 2_500)).toMatchObject({
      millionRial: null,
      thousandUsd: 2.5,
      fxRateRialPerUsd: null,
    });
    expect(buildCostEstimateView(2_000_000, 2_000)).toMatchObject({
      millionRial: 2,
      thousandUsd: 2,
      fxRateRialPerUsd: 1_000,
    });

    const { rerender } = renderWithProviders(
      <CostEstimateFigures totalRial={2_000_000} totalUsd={2_000} isFa />,
      { locale: 'fa' },
    );
    expect(screen.getByText(/میلیون ریال/)).toBeInTheDocument();
    expect(screen.getByText(/هزار دلار/)).toBeInTheDocument();
    expect(screen.getByText(/نرخ تسعیر \(ریال\/دلار\)/)).toBeInTheDocument();

    rerender(<CostEstimateFigures totalRial={5_000_000} totalUsd={0} isFa />);
    expect(screen.getByText(/میلیون ریال/)).toBeInTheDocument();
    expect(screen.queryByText(/هزار دلار/)).not.toBeInTheDocument();
    expect(screen.queryByText(/نرخ تسعیر/)).not.toBeInTheDocument();

    rerender(<CostEstimateFigures totalRial={0} totalUsd={2_500} isFa />);
    expect(screen.queryByText(/میلیون ریال/)).not.toBeInTheDocument();
    expect(screen.getByText(/هزار دلار/)).toBeInTheDocument();
    expect(screen.queryByText(/نرخ تسعیر/)).not.toBeInTheDocument();
  });
});
