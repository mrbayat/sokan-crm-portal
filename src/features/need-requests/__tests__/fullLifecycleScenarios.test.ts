import { beforeEach, describe, expect, it } from 'vitest';
import { MOCK_SOKAN_USERS } from '@/features/auth';
import { resetSokanMockStore } from '@/test/handlers';
import type { NeedRequestDossier } from '../schemas/needRequestSchemas';
import {
  STAGE_SLUG_BY_CODE,
  type ActionablePhase1StageCode,
} from '../schemas/stageWorkflowSchemas';
import { computeReviewDeadline } from '../utils/reviewDeadline';

async function loginAsUsername(username: string) {
  const user = MOCK_SOKAN_USERS.find((u) => u.username === username);
  if (!user) throw new Error(`Unknown mock user: ${username}`);
  const res = await fetch('/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: user.username, password: user.password }),
  });
  expect(res.status).toBe(200);
  return user;
}

async function logout() {
  await fetch('/api/v1/auth/logout', { method: 'POST' });
}

async function postStage(
  dossierId: string,
  stage: ActionablePhase1StageCode,
  payload: Record<string, unknown>,
) {
  const slug = STAGE_SLUG_BY_CODE[stage];
  return fetch(`/api/v1/need-requests/${dossierId}/stages/${slug}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

function buildValidCreatePayload(overrides: Record<string, unknown> = {}) {
  return {
    title: 'سامانه رادار تاکتیکی باند ایکس',
    applicantUnitId: 'فرماندهی فنی',
    requestDomainId: 'پدافند هوایی',
    urgency: 'URGENT',
    purchaseType: 'DOMESTIC',
    domesticSupplierType: 'PRIVATE_COMPANY',
    discoveryChannel: 'KNOWLEDGE_BASED',
    requiredDate: '1406-05-10',
    targetUtilizationLocation: 'منطقه یکم بندر عباس، منطقه دوم جاسک',
    initialDescription: 'تجهیز راداری برد کوتاه با قابلیت رهگیری هم‌زمان اهداف سطحی و هوایی.',
    discoveryNotes: 'بازدید فنی از شرکت دانش‌بنیان انجام شد.',
    necessity: 'تکمیل پوشش راداری شناورهای پشتیبانی.',
    approvalAuthorityLevel: 'LOGISTICS_DEPUTY',
    items: [
      {
        name: 'کابل کواکسیال نظامی کم‌تلفات',
        model: 'RG-400',
        partNumber: 'PN-400-X',
        quantity: 12.5,
        unit: 'METER',
        unitPriceRial: 20_000_000,
        unitPriceUsd: 40,
      },
      {
        name: 'واحد پردازش سیگنال راداری',
        model: 'DSP-90',
        partNumber: 'PN-90-DSP',
        quantity: 2,
        unit: 'DEVICE',
        unitPriceRial: 5_000_000_000,
        unitPriceUsd: 10_000,
      },
    ],
    attachments: [],
    ...overrides,
  };
}

function buildStage2Payload(lockVersion: number, actionResult = 'APPROVE_NEXT') {
  return {
    operationalNeedLevel: 'CRITICAL',
    missionImportanceLevel: 'VERY_IMPORTANT',
    suggestedPriorityRank: 'P1',
    evaluationJustification: 'نیاز عملیاتی تأییدشده برای ناوگان جنوب.',
    answers: {
      evalQ1: 'تأثیر مستقیم بر کشف اهداف هوایی ارتفاع پست.',
      evalQ2: 'جایگزینی رادارهای فرسوده ناوگان.',
      evalQ3: 'هم‌راستا با طرح جامع دفاع ساحلی.',
      evalQ4: 'پیشنهاد اولویت یک در برنامه سال جاری.',
    },
    finalOpinion: 'مورد تأیید کارگروه ارزیابی عملیات.',
    actionResult,
    lockVersion,
  };
}

function buildStage3Payload(lockVersion: number, actionResult = 'APPROVE_NEXT') {
  return {
    answers: {
      complianceQ1: 'انطباق کامل با سناریوهای عملیاتی یگان‌های شناور.',
      complianceQ2: 'تغییر ساختاری جزئی در کاربری پیش‌بینی شده است.',
    },
    requiredQuantity: 2,
    depotAllocations: [{ quantity: 2, location: 'بندرعباس' }],
    utilizationAllocations: [
      { quantity: 1, location: 'منطقه یکم بندر عباس' },
      { quantity: 1, location: 'منطقه دوم جاسک' },
    ],
    generalStaffAlignment: 'ALIGNED',
    operationalImportance: 'CRITICAL',
    operationalImpactPercent: 75,
    finalOpinion: 'انطباق عملیاتی مورد تأیید است.',
    actionResult,
    lockVersion,
  };
}

function buildStage4Payload(lockVersion: number, actionResult = 'APPROVE_NEXT') {
  return {
    requiresStructure: 'YES',
    structureExistsInSystem: 'YES',
    designedStructureSummary: 'ایجاد دسته تعمیر و نگهداری رادار در منطقه یکم و دوم.',
    structureApprovalRef: 'مصوبه-۱۴۰۵-۴۱۲',
    proposedDeploymentLocation: 'منطقه یکم بندر عباس و منطقه دوم جاسک',
    proposedOrganization: 'معاونت فنی منطقه یکم',
    finalOpinion: 'ساختار پیشنهادی بررسی و تأیید شد.',
    actionResult,
    lockVersion,
  };
}

function buildStage5Payload(lockVersion: number, actionResult = 'APPROVE_NEXT') {
  return {
    coversOperationalNeed: 'YES',
    beneficiaryAndDeploymentConfirm: 'یگان‌های بهره‌بردار و محل استقرار تأیید می‌شوند.',
    planningDeputyOpinion: 'از منظر بودجه و ساختار مصوب بلامانع است.',
    finalOpinion: 'تأیید معاونت طرح و برنامه.',
    actionResult,
    lockVersion,
  };
}

function buildStage6Payload(
  lockVersion: number,
  operationsFinalDecision:
    | 'APPROVE_TO_UNIT'
    | 'RETURN_TO_PLANNING'
    | 'RETURN_TO_COMPLIANCE'
    | 'REJECT' = 'APPROVE_TO_UNIT',
) {
  return {
    complianceApprovalResult: 'APPROVED',
    complianceApprovalOpinion: 'انطباق عملیاتی تأیید شد.',
    structureApprovalResult: 'APPROVED',
    structureApprovalOpinion: 'ساختار پیشنهادی تأیید شد.',
    finalOpinion: 'جمع‌بندی نهایی معاونت عملیات.',
    operationsFinalDecision,
    lockVersion,
  };
}

function buildStage7Payload(lockVersion: number) {
  return {
    answers: {
      docsQ1: 'نمونه اولیه صنعتی ساخته‌شده و منطبق بر پیوست فنی است.',
      docsQ2: 'اعتبار در ردیف بودجه سالیانه پیش‌بینی شده است.',
      docsQ3: 'زیرساخت نصب و تغذیه در اسکله آماده است.',
      docsQ4: 'پشتیبانی ۵ ساله، آموزش و قطعات یدکی لحاظ شده است.',
    },
    supplementaryNotes: 'کلیه مدارک فنی پیوست شد.',
    attachments: [
      {
        fileId: 'att-stage7-1',
        fileName: 'پاسخ_مستندات_فنی.pdf',
        documentType: 'TECHNICAL_ANNEX',
        fileSizeBytes: 512_000,
        mimeType: 'application/pdf',
        stageCode: 'DOCUMENT_COMPLETION',
        version: 1,
      },
    ],
    lockVersion,
  };
}

function buildStage8Payload(lockVersion: number, actionResult = 'APPROVE_NEXT') {
  return {
    technicalAnnexAligned: 'YES',
    technicalNotesAndDiscrepancies: 'مغایرتی مشاهده نشد؛ پیوست‌ها کامل است.',
    itemsAndQuantitiesClear: 'YES',
    deliveryCriteriaClear: 'YES',
    costEstimateBasisSufficient: 'YES',
    finalOpinion: 'تأیید نهایی رابط فنی تخصصی و تکمیل فاز اول.',
    actionResult,
    lockVersion,
  };
}

describe('Phase 1 full lifecycle & project-document scenarios', () => {
  beforeEach(async () => {
    resetSokanMockStore();
    await logout();
  });

  it('Scenario A: completes full end-to-end happy path from Stage 1 to Stage 9 preserving trackingCode', async () => {
    await loginAsUsername('req.karimi');
    const createRes = await fetch('/api/v1/need-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildValidCreatePayload()),
    });
    expect(createRes.status).toBe(201);
    let dossier = (await createRes.json()) as NeedRequestDossier;

    const initialTrackingCode = dossier.trackingCode;
    expect(initialTrackingCode).toMatch(/^DOM-PRV-\d{4}-D03-\d{6}$/);
    expect(dossier.currentStage).toBe('EVALUATION_PRIORITIZATION');
    expect(dossier.status).toBe('IN_PROGRESS');
    expect(dossier.applicantUnitId).toBe('فرماندهی فنی');
    expect(dossier.submissions).toHaveLength(1);
    expect(dossier.submissions[0]?.stage).toBe('NEED_REGISTRATION');
    expect(dossier.submissions[0]?.decision).toBe('SUBMIT');

    // Stage 2: ops.eval
    await loginAsUsername('ops.eval');
    const s2Res = await postStage(
      dossier.id,
      'EVALUATION_PRIORITIZATION',
      buildStage2Payload(dossier.lockVersion),
    );
    expect(s2Res.status).toBe(200);
    dossier = (await s2Res.json()) as NeedRequestDossier;
    expect(dossier.currentStage).toBe('OPERATIONAL_COMPLIANCE');
    expect(dossier.status).toBe('IN_PROGRESS');

    // Stage 3: ops.comp
    await loginAsUsername('ops.comp');
    const s3Res = await postStage(
      dossier.id,
      'OPERATIONAL_COMPLIANCE',
      buildStage3Payload(dossier.lockVersion),
    );
    expect(s3Res.status).toBe(200);
    dossier = (await s3Res.json()) as NeedRequestDossier;
    expect(dossier.currentStage).toBe('STRUCTURE_REVIEW');

    // Stage 4: plan.mgr
    await loginAsUsername('plan.mgr');
    const s4Res = await postStage(
      dossier.id,
      'STRUCTURE_REVIEW',
      buildStage4Payload(dossier.lockVersion),
    );
    expect(s4Res.status).toBe(200);
    dossier = (await s4Res.json()) as NeedRequestDossier;
    expect(dossier.currentStage).toBe('STRUCTURE_APPROVAL_PLANNING');

    // Stage 5: plan.naderi
    await loginAsUsername('plan.naderi');
    const s5Res = await postStage(
      dossier.id,
      'STRUCTURE_APPROVAL_PLANNING',
      buildStage5Payload(dossier.lockVersion),
    );
    expect(s5Res.status).toBe(200);
    dossier = (await s5Res.json()) as NeedRequestDossier;
    expect(dossier.currentStage).toBe('FINAL_OPERATIONAL_APPROVAL');

    // Stage 6: ops.rezaei -> APPROVE_TO_UNIT
    await loginAsUsername('ops.rezaei');
    const s6Res = await postStage(
      dossier.id,
      'FINAL_OPERATIONAL_APPROVAL',
      buildStage6Payload(dossier.lockVersion, 'APPROVE_TO_UNIT'),
    );
    expect(s6Res.status).toBe(200);
    dossier = (await s6Res.json()) as NeedRequestDossier;
    expect(dossier.currentStage).toBe('DOCUMENT_COMPLETION');
    expect(dossier.status).toBe('APPROVED');

    // Stage 7: req.karimi -> DOCUMENT_COMPLETION
    await loginAsUsername('req.karimi');
    const s7Res = await postStage(
      dossier.id,
      'DOCUMENT_COMPLETION',
      buildStage7Payload(dossier.lockVersion),
    );
    expect(s7Res.status).toBe(200);
    dossier = (await s7Res.json()) as NeedRequestDossier;
    expect(dossier.currentStage).toBe('TECHNICAL_LIAISON_REVIEW');
    expect(dossier.status).toBe('IN_PROGRESS');
    expect(dossier.attachments.some((a) => a.fileId === 'att-stage7-1')).toBe(true);
    const s7Sub = dossier.submissions.at(-1)!;
    expect(s7Sub.questionAnswers?.map((q) => q.questionCode)).toEqual([
      'docsQ1',
      'docsQ2',
      'docsQ3',
      'docsQ4',
    ]);

    // Stage 8: sup.farhadi -> PHASE1_COMPLETED
    await loginAsUsername('sup.farhadi');
    const s8Res = await postStage(
      dossier.id,
      'TECHNICAL_LIAISON_REVIEW',
      buildStage8Payload(dossier.lockVersion, 'APPROVE_NEXT'),
    );
    expect(s8Res.status).toBe(200);
    dossier = (await s8Res.json()) as NeedRequestDossier;
    expect(dossier.currentStage).toBe('PHASE1_COMPLETED');
    expect(dossier.status).toBe('COMPLETED');
    expect(dossier.reviewDeadline.isOverdue).toBe(false);
    expect(dossier.trackingCode).toBe(initialTrackingCode);
    expect(dossier.submissions).toHaveLength(8);
  });

  it('Scenario B1: Stage 4 return to Stage 1 and resubmit returns directly to Stage 4 with unchanged trackingCode', async () => {
    // d-102 in mockNeedRequests starts at STRUCTURE_REVIEW (Stage 4)
    await loginAsUsername('plan.mgr');
    const detailRes = await fetch('/api/v1/need-requests/d-102');
    let dossier = (await detailRes.json()) as NeedRequestDossier;
    const originalTrackingCode = dossier.trackingCode;

    const returnRes = await postStage(
      'd-102',
      'STRUCTURE_REVIEW',
      buildStage4Payload(dossier.lockVersion, 'RETURN_FOR_REVISION'),
    );
    expect(returnRes.status).toBe(200);
    dossier = (await returnRes.json()) as NeedRequestDossier;
    expect(dossier.currentStage).toBe('NEED_REGISTRATION');
    expect(dossier.status).toBe('RETURNED');
    expect(dossier.submissions.at(-1)?.returnTargetStage).toBe('STRUCTURE_REVIEW');

    // Resubmit by req.karimi even changing purchaseType/domain
    await loginAsUsername('req.karimi');
    const resubmitRes = await fetch('/api/v1/need-requests/d-102/resubmit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        buildValidCreatePayload({
          purchaseType: 'FOREIGN',
          domesticSupplierType: 'FOREIGN_SUPPLIER',
          requestDomainId: 'موشکی',
          lockVersion: dossier.lockVersion,
        }),
      ),
    });
    expect(resubmitRes.status).toBe(200);
    const resubmitted = (await resubmitRes.json()) as NeedRequestDossier;
    expect(resubmitted.trackingCode).toBe(originalTrackingCode);
    expect(resubmitted.currentStage).toBe('STRUCTURE_REVIEW');
    expect(resubmitted.status).toBe('IN_PROGRESS');
  });

  it('Scenario B2: Stage 6 returns to Stage 5 or Stage 3, and Stage 8 returns to Stage 7 and comes back to Stage 8', async () => {
    // Advance d-102 to Stage 6
    await loginAsUsername('plan.mgr');
    let dossier = (await (await fetch('/api/v1/need-requests/d-102')).json()) as NeedRequestDossier;
    dossier = (await (
      await postStage('d-102', 'STRUCTURE_REVIEW', buildStage4Payload(dossier.lockVersion))
    ).json()) as NeedRequestDossier;

    await loginAsUsername('plan.naderi');
    dossier = (await (
      await postStage(
        'd-102',
        'STRUCTURE_APPROVAL_PLANNING',
        buildStage5Payload(dossier.lockVersion),
      )
    ).json()) as NeedRequestDossier;

    // Stage 6 -> RETURN_TO_COMPLIANCE
    await loginAsUsername('ops.rezaei');
    const toCompRes = await postStage(
      'd-102',
      'FINAL_OPERATIONAL_APPROVAL',
      buildStage6Payload(dossier.lockVersion, 'RETURN_TO_COMPLIANCE'),
    );
    expect(toCompRes.status).toBe(200);
    dossier = (await toCompRes.json()) as NeedRequestDossier;
    expect(dossier.currentStage).toBe('OPERATIONAL_COMPLIANCE');
    expect(dossier.status).toBe('RETURNED');

    // Stage 8 (d-104) -> RETURN_FOR_REVISION goes to DOCUMENT_COMPLETION, then back to TECHNICAL_LIAISON_REVIEW
    await loginAsUsername('sup.farhadi');
    let d104 = (await (await fetch('/api/v1/need-requests/d-104')).json()) as NeedRequestDossier;
    const s8Return = await postStage(
      'd-104',
      'TECHNICAL_LIAISON_REVIEW',
      buildStage8Payload(d104.lockVersion, 'RETURN_FOR_REVISION'),
    );
    expect(s8Return.status).toBe(200);
    d104 = (await s8Return.json()) as NeedRequestDossier;
    expect(d104.currentStage).toBe('DOCUMENT_COMPLETION');
    expect(d104.status).toBe('RETURNED');
    expect(d104.submissions.at(-1)?.returnTargetStage).toBe('TECHNICAL_LIAISON_REVIEW');

    await loginAsUsername('req.karimi');
    const s7Resubmit = await postStage(
      'd-104',
      'DOCUMENT_COMPLETION',
      buildStage7Payload(d104.lockVersion),
    );
    expect(s7Resubmit.status).toBe(200);
    d104 = (await s7Resubmit.json()) as NeedRequestDossier;
    expect(d104.currentStage).toBe('TECHNICAL_LIAISON_REVIEW');
    expect(d104.status).toBe('IN_PROGRESS');
  });

  it('Scenario C: Reject with only finalOpinion closes dossier and blocks further stage actions', async () => {
    await loginAsUsername('ops.eval');
    const d101 = (await (await fetch('/api/v1/need-requests/d-101')).json()) as NeedRequestDossier;

    const rejectRes = await postStage('d-101', 'EVALUATION_PRIORITIZATION', {
      finalOpinion: 'عدم توجیه عملیاتی در شرایط فعلی.',
      actionResult: 'REJECT',
      lockVersion: d101.lockVersion,
    });
    expect(rejectRes.status).toBe(200);
    const rejected = (await rejectRes.json()) as NeedRequestDossier;
    expect(rejected.status).toBe('REJECTED');
    expect(rejected.reviewDeadline.isOverdue).toBe(false);

    // Subsequent action on rejected dossier fails with 409
    const retryRes = await postStage(
      'd-101',
      'EVALUATION_PRIORITIZATION',
      buildStage2Payload(rejected.lockVersion),
    );
    expect(retryRes.status).toBe(409);
  });

  it('Scenario D: Draft save/update/submit and Cancel request + OPS_EVAL_MGR decision rules', async () => {
    await loginAsUsername('req.karimi');

    // 1. Create empty/partial draft
    const draftRes = await fetch('/api/v1/need-requests/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'پیش‌نویس اولیه', items: [], attachments: [] }),
    });
    expect(draftRes.status).toBe(201);
    let draft = (await draftRes.json()) as NeedRequestDossier;
    const draftTracking = draft.trackingCode;
    expect(draft.status).toBe('DRAFT');
    expect(draft.currentStage).toBe('NEED_REGISTRATION');
    expect(draft.submissions).toHaveLength(0);

    // 2. Cancel on DRAFT returns 409
    const cancelDraftRes = await fetch(`/api/v1/need-requests/${draft.id}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'تلاش برای لغو پیش‌نویس' }),
    });
    expect(cancelDraftRes.status).toBe(409);

    // 3. Patch draft keeps trackingCode
    const patchRes = await fetch(`/api/v1/need-requests/${draft.id}/draft`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'پیش‌نویس تکمیل‌شده',
        lockVersion: draft.lockVersion,
      }),
    });
    expect(patchRes.status).toBe(200);
    draft = (await patchRes.json()) as NeedRequestDossier;
    expect(draft.trackingCode).toBe(draftTracking);

    // 4. Submit draft -> IN_PROGRESS at Stage 2, same trackingCode
    const submitRes = await fetch(`/api/v1/need-requests/${draft.id}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...buildValidCreatePayload(),
        lockVersion: draft.lockVersion,
      }),
    });
    expect(submitRes.status).toBe(200);
    let submitted = (await submitRes.json()) as NeedRequestDossier;
    expect(submitted.trackingCode).toBe(draftTracking);
    expect(submitted.status).toBe('IN_PROGRESS');
    expect(submitted.currentStage).toBe('EVALUATION_PRIORITIZATION');

    // 5. Request cancel before Stage 2 acts -> PENDING
    const cancelReqRes = await fetch(`/api/v1/need-requests/${submitted.id}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'تغییر اولویت مأموریتی یگان' }),
    });
    expect(cancelReqRes.status).toBe(200);
    submitted = (await cancelReqRes.json()) as NeedRequestDossier;
    expect(submitted.cancelRequest?.status).toBe('PENDING');

    // 6. Non-ops-eval user cannot decide cancel (403)
    const forbiddenDecision = await fetch(`/api/v1/need-requests/${submitted.id}/cancel-decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision: 'APPROVE', lockVersion: submitted.lockVersion }),
    });
    expect(forbiddenDecision.status).toBe(403);

    // 7. ops.eval rejects cancel -> cancelRequest cleared
    await loginAsUsername('ops.eval');
    const rejectCancel = await fetch(`/api/v1/need-requests/${submitted.id}/cancel-decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision: 'REJECT', lockVersion: submitted.lockVersion }),
    });
    expect(rejectCancel.status).toBe(200);
    submitted = (await rejectCancel.json()) as NeedRequestDossier;
    expect(submitted.cancelRequest).toBeNull();
    expect(submitted.status).toBe('IN_PROGRESS');

    // 8. Requester requests cancel again, ops.eval approves -> ARCHIVED
    await loginAsUsername('req.karimi');
    const cancelReq2 = await fetch(`/api/v1/need-requests/${submitted.id}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'توقف نهایی پروژه در یگان' }),
    });
    expect(cancelReq2.status).toBe(200);
    submitted = (await cancelReq2.json()) as NeedRequestDossier;

    await loginAsUsername('ops.eval');
    const approveCancel = await fetch(`/api/v1/need-requests/${submitted.id}/cancel-decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision: 'APPROVE', lockVersion: submitted.lockVersion }),
    });
    expect(approveCancel.status).toBe(200);
    submitted = (await approveCancel.json()) as NeedRequestDossier;
    expect(submitted.status).toBe('ARCHIVED');

    // 9. Cancel after Stage 2 has already acted (act on d-101 first, then cancel -> 409)
    const d101 = (await (await fetch('/api/v1/need-requests/d-101')).json()) as NeedRequestDossier;
    const s2Res = await postStage(
      'd-101',
      'EVALUATION_PRIORITIZATION',
      buildStage2Payload(d101.lockVersion),
    );
    expect(s2Res.status).toBe(200);

    await loginAsUsername('req.karimi');
    const lateCancel = await fetch('/api/v1/need-requests/d-101/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'درخواست لغو دیرهنگام' }),
    });
    expect(lateCancel.status).toBe(409);
  });

  it('Scenario E: enforces 401 unauthenticated, 403 RBAC, 409 lockVersion conflict, and reviewDeadline SLA', async () => {
    // 401 when unauthenticated
    const unauthRes = await postStage('d-101', 'EVALUATION_PRIORITIZATION', buildStage2Payload(1));
    expect(unauthRes.status).toBe(401);

    // 403 when wrong role tries to act on Stage 2
    await loginAsUsername('ops.comp');
    const wrongRoleRes = await postStage(
      'd-101',
      'EVALUATION_PRIORITIZATION',
      buildStage2Payload(2),
    );
    expect(wrongRoleRes.status).toBe(403);

    // 403 for reserved role cmd.mahmoudi
    await loginAsUsername('cmd.mahmoudi');
    const reservedRoleRes = await postStage(
      'd-101',
      'EVALUATION_PRIORITIZATION',
      buildStage2Payload(2),
    );
    expect(reservedRoleRes.status).toBe(403);

    // 409 on stale lockVersion
    await loginAsUsername('ops.eval');
    const staleRes = await postStage('d-101', 'EVALUATION_PRIORITIZATION', buildStage2Payload(999));
    expect(staleRes.status).toBe(409);

    // Review deadline SLA: URGENT=2d, IMPORTANT=3d, NORMAL=4d, overdue when daysRemaining < 0
    const entered = '2026-12-10T08:00:00.000Z';
    expect(
      computeReviewDeadline({
        urgency: 'URGENT',
        stageEnteredAt: entered,
        now: '2026-12-11T10:00:00.000Z',
      }),
    ).toMatchObject({ daysRemaining: 1, isOverdue: false });
    expect(
      computeReviewDeadline({
        urgency: 'URGENT',
        stageEnteredAt: entered,
        now: '2026-12-13T10:00:00.000Z',
      }),
    ).toMatchObject({ daysRemaining: -1, isOverdue: true });
    expect(
      computeReviewDeadline({
        urgency: 'IMPORTANT',
        stageEnteredAt: entered,
        now: '2026-12-13T10:00:00.000Z',
      }),
    ).toMatchObject({ daysRemaining: 0, isOverdue: false });
    expect(
      computeReviewDeadline({
        urgency: 'NORMAL',
        stageEnteredAt: entered,
        now: '2026-12-13T10:00:00.000Z',
      }),
    ).toMatchObject({ daysRemaining: 1, isOverdue: false });
  });
});
