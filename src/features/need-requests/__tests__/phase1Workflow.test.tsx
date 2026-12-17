import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { MOCK_SOKAN_USERS } from '@/features/auth';
import { resetSokanMockStore } from '@/test/handlers';
import { renderWithProviders } from '@/test/renderWithProviders';
import { server } from '@/test/server';
import { NeedRequestDecisionPage } from '../pages/NeedRequestDecisionPage';
import {
  STAGE_FORM_CONFIGS,
  STAGE_SCHEMA_BY_CODE,
  stage2InputSchema,
  stage3InputSchema,
  stage4InputSchema,
  stage6InputSchema,
  stage7InputSchema,
} from '../schemas/stageWorkflowSchemas';
import { StageQuestionsService } from '../services/stageQuestionsService';
import { getStageReadOnlyMessage } from '../utils/needRequestFormatters';

async function loginAs(roleCode: string) {
  const user = MOCK_SOKAN_USERS.find((u) => u.roleCode === roleCode)!;
  await fetch('/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: user.username, password: user.password }),
  });
  return user;
}

describe('Phase 1 v2.2.0 schema & structure rules', () => {
  it('requires stage 4 structure fields only when requiresStructure is YES', () => {
    const base = {
      finalOpinion: 'نظریه نهایی',
      actionResult: 'APPROVE_NEXT' as const,
      lockVersion: 1,
    };
    const missingGate = stage4InputSchema.safeParse(base);
    expect(missingGate.success).toBe(false);

    const withoutStructure = stage4InputSchema.safeParse({
      ...base,
      requiresStructure: 'NO',
    });
    expect(withoutStructure.success).toBe(true);

    const yesWithoutDetails = stage4InputSchema.safeParse({
      ...base,
      requiresStructure: 'YES',
    });
    expect(yesWithoutDetails.success).toBe(false);
    if (!yesWithoutDetails.success) {
      const paths = yesWithoutDetails.error.issues.map((issue) => issue.path.join('.'));
      expect(paths).toEqual(
        expect.arrayContaining([
          'designedStructureSummary',
          'structureApprovalRef',
          'proposedDeploymentLocation',
          'proposedOrganization',
        ]),
      );
    }
  });

  it('enforces file upload ONLY in stage 7 and NO common final section in stage 7', () => {
    for (const [code, cfg] of Object.entries(STAGE_FORM_CONFIGS)) {
      if (code === 'DOCUMENT_COMPLETION') {
        expect(cfg.hasFileUpload).toBe(true);
        expect(cfg.hasCommonFinalSection).toBe(false);
        expect(cfg.fields).toHaveLength(6);
        expect(
          cfg.fields.filter((f) => Array.isArray(f.name) && f.name[0] === 'answers'),
        ).toHaveLength(4);
      } else {
        expect(cfg.hasFileUpload).toBe(false);
        expect(cfg.hasCommonFinalSection).toBe(true);
      }
    }
  });

  it('keeps suggestedPriorityRank optional in stage 2 and requires the other 9 fields', () => {
    const validWithoutPriority = stage2InputSchema.safeParse({
      operationalNeedLevel: 'CRITICAL',
      missionImportanceLevel: 'VERY_IMPORTANT',
      suggestedPriorityRank: null,
      evaluationJustification: 'توجیه ارزیابی معتبر',
      answers: {
        evalQ1: 'پاسخ ۱',
        evalQ2: 'پاسخ ۲',
        evalQ3: 'پاسخ ۳',
        evalQ4: 'پاسخ ۴',
      },
      finalOpinion: 'نظریه نهایی',
      actionResult: 'APPROVE_NEXT',
      lockVersion: 2,
    });
    expect(validWithoutPriority.success).toBe(true);

    const missingJustification = stage2InputSchema.safeParse({
      operationalNeedLevel: 'CRITICAL',
      missionImportanceLevel: 'VERY_IMPORTANT',
      evaluationJustification: '',
      answers: {
        evalQ1: 'پاسخ ۱',
        evalQ2: 'پاسخ ۲',
        evalQ3: 'پاسخ ۳',
        evalQ4: 'پاسخ ۴',
      },
      finalOpinion: 'نظریه نهایی',
      actionResult: 'APPROVE_NEXT',
      lockVersion: 2,
    });
    expect(missingJustification.success).toBe(false);
  });

  it('requires only finalOpinion when the decision is reject', () => {
    const rejectOnly = {
      finalOpinion: 'عدم تأیید به دلیل عدم انطباق با نیاز',
      lockVersion: 2,
    };

    expect(
      STAGE_SCHEMA_BY_CODE.EVALUATION_PRIORITIZATION.safeParse({
        ...rejectOnly,
        actionResult: 'REJECT',
      }).success,
    ).toBe(true);
    expect(
      STAGE_SCHEMA_BY_CODE.OPERATIONAL_COMPLIANCE.safeParse({
        ...rejectOnly,
        actionResult: 'REJECT',
      }).success,
    ).toBe(true);
    expect(
      STAGE_SCHEMA_BY_CODE.STRUCTURE_REVIEW.safeParse({
        ...rejectOnly,
        actionResult: 'REJECT',
      }).success,
    ).toBe(true);
    expect(
      STAGE_SCHEMA_BY_CODE.STRUCTURE_APPROVAL_PLANNING.safeParse({
        ...rejectOnly,
        actionResult: 'REJECT',
      }).success,
    ).toBe(true);
    expect(
      STAGE_SCHEMA_BY_CODE.FINAL_OPERATIONAL_APPROVAL.safeParse({
        ...rejectOnly,
        operationsFinalDecision: 'REJECT',
      }).success,
    ).toBe(true);
    expect(
      STAGE_SCHEMA_BY_CODE.TECHNICAL_LIAISON_REVIEW.safeParse({
        ...rejectOnly,
        actionResult: 'REJECT',
      }).success,
    ).toBe(true);

    expect(
      STAGE_SCHEMA_BY_CODE.EVALUATION_PRIORITIZATION.safeParse({
        ...rejectOnly,
        actionResult: 'APPROVE_NEXT',
      }).success,
    ).toBe(false);
    expect(
      STAGE_SCHEMA_BY_CODE.EVALUATION_PRIORITIZATION.safeParse({
        ...rejectOnly,
        actionResult: 'RETURN_FOR_REVISION',
      }).success,
    ).toBe(false);
    expect(
      STAGE_SCHEMA_BY_CODE.FINAL_OPERATIONAL_APPROVAL.safeParse({
        finalOpinion: 'نظریه نهایی',
        operationsFinalDecision: 'APPROVE_TO_UNIT',
        lockVersion: 2,
      }).success,
    ).toBe(false);
    expect(
      STAGE_SCHEMA_BY_CODE.EVALUATION_PRIORITIZATION.safeParse({
        actionResult: 'REJECT',
        lockVersion: 2,
      }).success,
    ).toBe(false);
    expect(
      STAGE_SCHEMA_BY_CODE.DOCUMENT_COMPLETION.safeParse({
        attachments: [],
        lockVersion: 1,
      }).success,
    ).toBe(false);
  });

  it('requires stage 7 docs questions and validates stage 6 operationsFinalDecision', () => {
    expect(stage7InputSchema.safeParse({ attachments: [], lockVersion: 1 }).success).toBe(false);
    expect(
      stage7InputSchema.safeParse({
        answers: {
          docsQ1: 'توضیح تحقیقاتی نبودن',
          docsQ2: 'اعتبارات سالیانه و پنج‌ساله',
          docsQ3: 'اقدامات زیرساختی',
          docsQ4: 'پشتیبانی دوره عمر',
        },
        attachments: [],
        lockVersion: 1,
      }).success,
    ).toBe(true);
    expect(
      stage6InputSchema.safeParse({
        complianceApprovalResult: 'APPROVED',
        complianceApprovalOpinion: 'تأیید انطباق',
        structureApprovalResult: 'APPROVED',
        structureApprovalOpinion: 'تأیید ساختار',
        finalOpinion: 'نظریه نهایی',
        operationsFinalDecision: 'INVALID_OPTION',
        lockVersion: 6,
      }).success,
    ).toBe(false);
  });

  it('loads verbatim stage 2 questions referencing بدنه سازمان', () => {
    const q = StageQuestionsService.getQuestionsForStage('EVALUATION_PRIORITIZATION');
    expect(q).toHaveLength(4);
    expect(q[0]?.questionText).toContain('بدنه سازمان');
  });

  it('loads verbatim stage 7 document completion questions', () => {
    const q = StageQuestionsService.getQuestionsForStage('DOCUMENT_COMPLETION');
    expect(q).toHaveLength(4);
    expect(q[0]?.questionCode).toBe('docsQ1');
    expect(q[0]?.questionText).toContain('پیوست فنی');
    expect(q[3]?.questionText).toContain('پشتیبانی دوره عمر');
  });
});

describe('Phase 1 v2.2.0 complete Happy Path (stages 2 -> 9) & routing', () => {
  beforeEach(() => {
    resetSokanMockStore();
  });

  it('advances dossier d-101 end-to-end from Stage 2 through Stage 8 to PHASE1_COMPLETED with append-only history', async () => {
    let lock = 2;

    // Stage 2 (ops eval manager)
    await loginAs('ROLE_OPS_EVAL_MGR');
    let res = await fetch('/api/v1/need-requests/d-101/stages/evaluation-prioritization', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        operationalNeedLevel: 'CRITICAL',
        missionImportanceLevel: 'VERY_IMPORTANT',
        evaluationJustification: 'توجیه کامل گام ۲',
        answers: {
          evalQ1: 'پاسخ ۱',
          evalQ2: 'پاسخ ۲',
          evalQ3: 'پاسخ ۳',
          evalQ4: 'پاسخ ۴',
        },
        finalOpinion: 'تأیید گام ۲',
        actionResult: 'APPROVE_NEXT',
        lockVersion: lock,
      }),
    });
    expect(res.status).toBe(200);
    let data = (await res.json()) as {
      currentStage: string;
      status: string;
      lockVersion: number;
      submissions: unknown[];
    };
    expect(data.currentStage).toBe('OPERATIONAL_COMPLIANCE');
    expect(data.status).toBe('IN_PROGRESS');
    lock = data.lockVersion;

    // Stage 3 (ops compliance manager)
    await loginAs('ROLE_OPS_COMPLIANCE_MGR');
    res = await fetch('/api/v1/need-requests/d-101/stages/operational-compliance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        answers: {
          complianceQ1: 'پاسخ انطباق ۱',
          complianceQ2:
            'تعداد: 30 | انبار: 10×کرمان، 10×تهران، 10×شیراز | بهره‌برداری: 10×کرمان، 10×تهران، 10×شیراز',
        },
        requiredQuantity: 30,
        depotAllocations: [
          { quantity: 10, location: 'کرمان' },
          { quantity: 10, location: 'تهران' },
          { quantity: 10, location: 'شیراز' },
        ],
        utilizationAllocations: [
          { quantity: 10, location: 'کرمان' },
          { quantity: 10, location: 'تهران' },
          { quantity: 10, location: 'شیراز' },
        ],
        generalStaffAlignment: 'ALIGNED',
        operationalImportance: 'CRITICAL',
        operationalImpactPercent: 80,
        finalOpinion: 'تأیید گام ۳',
        actionResult: 'APPROVE_NEXT',
        lockVersion: lock,
      }),
    });
    expect(res.status).toBe(200);
    data = (await res.json()) as typeof data;
    expect(data.currentStage).toBe('STRUCTURE_REVIEW');
    lock = data.lockVersion;

    // Stage 4 (plan manager)
    await loginAs('ROLE_PLAN_MGR');
    res = await fetch('/api/v1/need-requests/d-101/stages/structure-review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        designedStructureSummary: 'ساختار طراحی‌شده ناوشکن',
        structureApprovalRef: 'مصوبه ۱۴۰۵/۴۱۲',
        proposedDeploymentLocation: 'پایگاه دریایی بندرعباس',
        proposedOrganization: 'سازمان مصوب سطحی',
        finalOpinion: 'تأیید گام ۴',
        actionResult: 'APPROVE_NEXT',
        lockVersion: lock,
      }),
    });
    expect(res.status).toBe(200);
    data = (await res.json()) as typeof data;
    expect(data.currentStage).toBe('STRUCTURE_APPROVAL_PLANNING');
    lock = data.lockVersion;

    // Stage 5 (planning deputy)
    await loginAs('ROLE_PLAN_BUDGET_DEP');
    res = await fetch('/api/v1/need-requests/d-101/stages/structure-approval-planning', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        coversOperationalNeed: 'YES',
        beneficiaryAndDeploymentConfirm: 'تأیید استقرار و بهره‌بردار',
        planningDeputyOpinion: 'نظریه معاون طرح و برنامه',
        finalOpinion: 'تأیید گام ۵',
        actionResult: 'APPROVE_NEXT',
        lockVersion: lock,
      }),
    });
    expect(res.status).toBe(200);
    data = (await res.json()) as typeof data;
    expect(data.currentStage).toBe('FINAL_OPERATIONAL_APPROVAL');
    lock = data.lockVersion;

    // Stage 6 (operations) -> APPROVE_TO_UNIT
    await loginAs('ROLE_OPERATIONS_DEP');
    res = await fetch('/api/v1/need-requests/d-101/stages/final-operational-approval', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        complianceApprovalResult: 'APPROVED',
        complianceApprovalOpinion: 'تأیید انطباق',
        structureApprovalResult: 'APPROVED',
        structureApprovalOpinion: 'تأیید ساختار',
        finalOpinion: 'تأیید نهایی معاون عملیات',
        operationsFinalDecision: 'APPROVE_TO_UNIT',
        lockVersion: lock,
      }),
    });
    expect(res.status).toBe(200);
    data = (await res.json()) as typeof data;
    expect(data.currentStage).toBe('DOCUMENT_COMPLETION');
    expect(data.status).toBe('APPROVED');
    lock = data.lockVersion;

    // Stage 7 (requester) -> required docsQs + optional notes/attachments
    await loginAs('ROLE_APPLICANT_UNIT');
    res = await fetch('/api/v1/need-requests/d-101/stages/document-completion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        answers: {
          docsQ1: 'محصول تحقیقاتی نیست و نمونه با پیوست فنی منطبق است.',
          docsQ2: 'اعتبار سالیانه و پنج‌ساله با مبلغ مورد نیاز منطبق است.',
          docsQ3: 'زیرساخت و تسهیلات لازم پیش‌بینی و اجرا شده است.',
          docsQ4: 'آموزش، گارانتی و قطعات یدکی در قرارداد پشتیبانی می‌شود.',
        },
        supplementaryNotes: 'مدارک تکمیلی پیوست شد.',
        attachments: [
          {
            fileId: 's7-1',
            fileName: 'final-annex.pdf',
            documentType: 'OTHER',
            fileSizeBytes: 1024,
            mimeType: 'application/pdf',
            stageCode: 'DOCUMENT_COMPLETION',
            version: 1,
          },
        ],
        lockVersion: lock,
      }),
    });
    expect(res.status).toBe(200);
    data = (await res.json()) as typeof data;
    expect(data.currentStage).toBe('TECHNICAL_LIAISON_REVIEW');
    expect(data.status).toBe('IN_PROGRESS');
    const stage7Sub = (
      data.submissions as { stage: string; questionAnswers?: { questionCode: string }[] }[]
    ).find((s) => s.stage === 'DOCUMENT_COMPLETION');
    expect(stage7Sub?.questionAnswers).toHaveLength(4);
    lock = data.lockVersion;

    // Stage 8 (support) -> PHASE1_COMPLETED
    await loginAs('ROLE_LOGISTICS_DEP');
    res = await fetch('/api/v1/need-requests/d-101/stages/technical-liaison-review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        technicalAnnexAligned: 'YES',
        technicalNotesAndDiscrepancies: 'مغایرتی مشاهده نشد.',
        itemsAndQuantitiesClear: 'YES',
        deliveryCriteriaClear: 'YES',
        costEstimateBasisSufficient: 'YES',
        finalOpinion: 'تأیید رابط فنی تخصصی',
        actionResult: 'APPROVE_NEXT',
        lockVersion: lock,
      }),
    });
    expect(res.status).toBe(200);
    data = (await res.json()) as typeof data;
    expect(data.currentStage).toBe('PHASE1_COMPLETED');
    expect(data.status).toBe('COMPLETED');
    // 1 initial submission + 7 stage submissions = 8 immutable entries
    expect(data.submissions).toHaveLength(8);
  });

  it('routes technical liaison RETURN_FOR_REVISION to document completion then back to the liaison', async () => {
    await loginAs('ROLE_LOGISTICS_DEP');

    const retRes = await fetch('/api/v1/need-requests/d-104/stages/technical-liaison-review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        technicalAnnexAligned: 'NEEDS_REVISION',
        technicalNotesAndDiscrepancies: 'پیوست فنی با مدارک یگان هم‌خوان نیست.',
        itemsAndQuantitiesClear: 'NEEDS_COMPLETION',
        deliveryCriteriaClear: 'YES',
        costEstimateBasisSufficient: 'YES',
        finalOpinion: 'مدارک تکمیل‌شده نیاز به اصلاح دارد.',
        actionResult: 'RETURN_FOR_REVISION',
        lockVersion: 7,
      }),
    });
    expect(retRes.status).toBe(200);
    const retData = (await retRes.json()) as {
      currentStage: string;
      status: string;
      lockVersion: number;
      submissions: { decision: string; returnTargetStage?: string }[];
    };
    expect(retData.currentStage).toBe('DOCUMENT_COMPLETION');
    expect(retData.status).toBe('RETURNED');
    const lastReturn = [...retData.submissions].reverse().find((s) => s.decision === 'RETURN');
    expect(lastReturn?.returnTargetStage).toBe('TECHNICAL_LIAISON_REVIEW');

    await loginAs('ROLE_APPLICANT_UNIT');
    const docsRes = await fetch('/api/v1/need-requests/d-104/stages/document-completion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        answers: {
          docsQ1: 'نمونه با پیوست اصلاح‌شده منطبق است.',
          docsQ2: 'اعتبار سالیانه پوشش می‌دهد.',
          docsQ3: 'زیرساخت آماده است.',
          docsQ4: 'پشتیبانی دوره عمر پیش‌بینی شده است.',
        },
        supplementaryNotes: 'مدارک اصلاح شد.',
        attachments: [],
        lockVersion: retData.lockVersion,
      }),
    });
    expect(docsRes.status).toBe(200);
    const docsData = (await docsRes.json()) as { currentStage: string; status: string };
    expect(docsData.currentStage).toBe('TECHNICAL_LIAISON_REVIEW');
    expect(docsData.status).toBe('IN_PROGRESS');
  });

  it('routes Stage 2 RETURN_FOR_REVISION to NEED_REGISTRATION then re-enters Stage 2 after unit resubmit', async () => {
    await loginAs('ROLE_OPS_EVAL_MGR');

    const retRes = await fetch('/api/v1/need-requests/d-101/stages/evaluation-prioritization', {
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
    });
    expect(retRes.status).toBe(200);
    const retData = (await retRes.json()) as {
      currentStage: string;
      status: string;
      lockVersion: number;
      title: string;
      applicantUnitId: string;
      requestDomainId: string;
      urgency: string;
      purchaseType: string;
      domesticSupplierType: string | null;
      discoveryChannel: string;
      requiredDate: string;
      targetUtilizationLocation: string;
      initialDescription: string;
      necessity: string;
      estimatedCostRial: number;
      approvalAuthorityLevel: string | null;
      items: unknown[];
      attachments: unknown[];
      submissions: { decision: string; returnTargetStage?: string }[];
    };
    expect(retData.currentStage).toBe('NEED_REGISTRATION');
    expect(retData.status).toBe('RETURNED');
    const lastReturn = [...retData.submissions].reverse().find((s) => s.decision === 'RETURN');
    expect(lastReturn?.returnTargetStage).toBe('EVALUATION_PRIORITIZATION');

    await loginAs('ROLE_APPLICANT_UNIT');
    const resubmitRes = await fetch('/api/v1/need-requests/d-101/resubmit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: `${retData.title} — اصلاح‌شده`,
        applicantUnitId: retData.applicantUnitId,
        requestDomainId: retData.requestDomainId,
        urgency: retData.urgency,
        purchaseType: retData.purchaseType,
        domesticSupplierType: retData.domesticSupplierType,
        discoveryChannel: retData.discoveryChannel,
        requiredDate: retData.requiredDate,
        targetUtilizationLocation: retData.targetUtilizationLocation,
        initialDescription: retData.initialDescription,
        necessity: retData.necessity,
        estimatedCostRial: retData.estimatedCostRial,
        approvalAuthorityLevel: retData.approvalAuthorityLevel ?? 'LOGISTICS_DEPUTY',
        items: retData.items,
        attachments: retData.attachments,
        lockVersion: retData.lockVersion,
      }),
    });
    expect(resubmitRes.status).toBe(200);
    const resubmitData = (await resubmitRes.json()) as { currentStage: string; status: string };
    expect(resubmitData.currentStage).toBe('EVALUATION_PRIORITIZATION');
    expect(resubmitData.status).toBe('IN_PROGRESS');

    resetSokanMockStore();
    await loginAs('ROLE_OPS_EVAL_MGR');
    const rejRes = await fetch('/api/v1/need-requests/d-101/stages/evaluation-prioritization', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        operationalNeedLevel: 'LOW_IMPORTANCE',
        missionImportanceLevel: 'LOW_IMPORTANCE',
        evaluationJustification: 'عدم تطابق با اولویت',
        answers: { evalQ1: '۱', evalQ2: '۲', evalQ3: '۳', evalQ4: '۴' },
        finalOpinion: 'عدم تأیید',
        actionResult: 'REJECT',
        lockVersion: 2,
      }),
    });
    expect(rejRes.status).toBe(200);
    const rejData = (await rejRes.json()) as { status: string };
    expect(rejData.status).toBe('REJECTED');
  });

  it('accepts reject with only finalOpinion and still rejects an incomplete approve', async () => {
    resetSokanMockStore();
    await loginAs('ROLE_OPS_EVAL_MGR');

    const approveRes = await fetch('/api/v1/need-requests/d-101/stages/evaluation-prioritization', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        finalOpinion: 'نظریه نهایی بدون بقیه فیلدها',
        actionResult: 'APPROVE_NEXT',
        lockVersion: 2,
      }),
    });
    expect(approveRes.status).toBe(422);

    const rejectRes = await fetch('/api/v1/need-requests/d-101/stages/evaluation-prioritization', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        finalOpinion: 'عدم تأیید به دلیل عدم انطباق با نیاز عملیاتی',
        actionResult: 'REJECT',
        lockVersion: 2,
      }),
    });
    expect(rejectRes.status).toBe(200);
    const rejectData = (await rejectRes.json()) as { status: string; currentStage: string };
    expect(rejectData.status).toBe('REJECTED');
    expect(rejectData.currentStage).toBe('EVALUATION_PRIORITIZATION');
  });

  it('supports all 4 operationsFinalDecision routes in Stage 6', async () => {
    const cases: {
      decision: string;
      expectedStage: string;
      expectedStatus: string;
    }[] = [
      {
        decision: 'APPROVE_TO_UNIT',
        expectedStage: 'DOCUMENT_COMPLETION',
        expectedStatus: 'APPROVED',
      },
      {
        decision: 'RETURN_TO_PLANNING',
        expectedStage: 'STRUCTURE_APPROVAL_PLANNING',
        expectedStatus: 'RETURNED',
      },
      {
        decision: 'RETURN_TO_COMPLIANCE',
        expectedStage: 'OPERATIONAL_COMPLIANCE',
        expectedStatus: 'RETURNED',
      },
      {
        decision: 'REJECT',
        expectedStage: 'FINAL_OPERATIONAL_APPROVAL',
        expectedStatus: 'REJECTED',
      },
    ];

    for (const c of cases) {
      resetSokanMockStore();
      await loginAs('ROLE_OPS_EVAL_MGR');
      // Move d-101 rapidly to Stage 6 via 4 valid calls
      const s2 = await (
        await fetch('/api/v1/need-requests/d-101/stages/evaluation-prioritization', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            operationalNeedLevel: 'CRITICAL',
            missionImportanceLevel: 'CRITICAL',
            evaluationJustification: 'ج',
            answers: { evalQ1: '۱', evalQ2: '۲', evalQ3: '۳', evalQ4: '۴' },
            finalOpinion: 'ن',
            actionResult: 'APPROVE_NEXT',
            lockVersion: 2,
          }),
        })
      ).json();
      await loginAs('ROLE_OPS_COMPLIANCE_MGR');
      const s3 = await (
        await fetch('/api/v1/need-requests/d-101/stages/operational-compliance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            answers: { complianceQ1: '۱', complianceQ2: 'تعداد: 10' },
            requiredQuantity: 10,
            depotAllocations: [{ quantity: 10, location: 'تهران' }],
            utilizationAllocations: [{ quantity: 10, location: 'بندرعباس' }],
            generalStaffAlignment: 'ALIGNED',
            operationalImportance: 'CRITICAL',
            operationalImpactPercent: 75,
            finalOpinion: 'ن',
            actionResult: 'APPROVE_NEXT',
            lockVersion: (s2 as { lockVersion: number }).lockVersion,
          }),
        })
      ).json();
      await loginAs('ROLE_PLAN_MGR');
      const s4 = await (
        await fetch('/api/v1/need-requests/d-101/stages/structure-review', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            designedStructureSummary: 'س',
            structureApprovalRef: 'ش',
            proposedDeploymentLocation: 'م',
            proposedOrganization: 'س',
            finalOpinion: 'ن',
            actionResult: 'APPROVE_NEXT',
            lockVersion: (s3 as { lockVersion: number }).lockVersion,
          }),
        })
      ).json();
      await loginAs('ROLE_PLAN_BUDGET_DEP');
      const s5 = await (
        await fetch('/api/v1/need-requests/d-101/stages/structure-approval-planning', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            coversOperationalNeed: 'YES',
            beneficiaryAndDeploymentConfirm: 'ب',
            planningDeputyOpinion: 'ن',
            finalOpinion: 'ن',
            actionResult: 'APPROVE_NEXT',
            lockVersion: (s4 as { lockVersion: number }).lockVersion,
          }),
        })
      ).json();
      await loginAs('ROLE_OPERATIONS_DEP');
      const s6Res = await fetch('/api/v1/need-requests/d-101/stages/final-operational-approval', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          complianceApprovalResult: 'APPROVED',
          complianceApprovalOpinion: 'ن',
          structureApprovalResult: 'APPROVED',
          structureApprovalOpinion: 'ن',
          finalOpinion: 'ن',
          operationsFinalDecision: c.decision,
          lockVersion: (s5 as { lockVersion: number }).lockVersion,
        }),
      });
      expect(s6Res.status).toBe(200);
      const s6 = (await s6Res.json()) as { currentStage: string; status: string };
      expect(s6.currentStage).toBe(c.expectedStage);
      expect(s6.status).toBe(c.expectedStatus);
    }
  });
});

describe('Phase 1 v2.2.0 UI: RBAC read-only message, stepper drawer & signature modal', () => {
  beforeEach(() => {
    resetSokanMockStore();
  });

  it('shows exact verbatim read-only message for unauthorized role', async () => {
    const applicant = MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_APPLICANT_UNIT')!;
    server.use(http.get('/api/v1/auth/me', () => HttpResponse.json(applicant)));

    renderWithProviders(
      <Routes>
        <Route path="/need-requests/:id" element={<NeedRequestDecisionPage />} />
      </Routes>,
      { locale: 'fa', initialEntries: ['/need-requests/d-101'] },
    );

    const expected = getStageReadOnlyMessage({
      currentStage: 'EVALUATION_PRIORITIZATION',
      status: 'IN_PROGRESS',
    });
    expect(await screen.findByText(expected)).toBeInTheDocument();
  });

  it('renders Stage 2 without file upload and opens read-only drawer without clearing form state', async () => {
    const opsUser = MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_OPS_EVAL_MGR')!;
    server.use(http.get('/api/v1/auth/me', () => HttpResponse.json(opsUser)));

    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/need-requests/:id" element={<NeedRequestDecisionPage />} />
      </Routes>,
      { locale: 'fa', initialEntries: ['/need-requests/d-101'] },
    );

    expect(await screen.findByText('ضرورت عملیاتی')).toBeInTheDocument();
    expect(screen.queryByText(/بارگذاری مدارک تکمیلی/)).toBeNull();
    expect(screen.getByRole('button', { name: /ثبت نظریه و ارجاع/ })).toBeInTheDocument();

    const textareas = screen.getAllByPlaceholderText('متن را وارد کنید…');
    await user.type(textareas[0]!, 'متن آزمایشی');

    await user.click(screen.getByRole('button', { name: 'ثبت درخواست' }));
    expect(await screen.findByText('سوابق مرحله')).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'بستن' })[0]!);

    expect(textareas[0]).toHaveValue('متن آزمایشی');
  });

  it('renders Decision Cards after finalOpinion, validates required selection, updates dynamic CTA & placeholder, and shows decision banner in SignatureModal', async () => {
    const opsUser = MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_OPS_EVAL_MGR')!;
    server.use(http.get('/api/v1/auth/me', () => HttpResponse.json(opsUser)));

    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/need-requests/:id" element={<NeedRequestDecisionPage />} />
      </Routes>,
      { locale: 'fa', initialEntries: ['/need-requests/d-101'] },
    );

    expect(await screen.findByText('ارسال به: انطباق عملیاتی')).toBeInTheDocument();
    expect(screen.getByText('بازگشت به یگان برای اصلاح فرم ثبت')).toBeInTheDocument();
    expect(screen.getByText('توقف فرآیند و مختومه‌سازی')).toBeInTheDocument();

    const finalOpinionLabel = screen.getByText('نظریه نهایی / جمع‌بندی کارشناس');
    const actionResultLabel = screen.getByText('نتیجه اقدام');
    expect(
      finalOpinionLabel.compareDocumentPosition(actionResultLabel) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    // Clicking submit without selecting/filling required fields shows errors on ALL 9 required fields (including all 4 questions evalQ1..evalQ4)
    await user.click(screen.getByRole('button', { name: /ثبت نظریه و ارجاع/ }));
    const requiredErrors = await screen.findAllByText('تکمیل این فیلد الزامی است.');
    expect(requiredErrors).toHaveLength(9);

    // Select "عودت جهت اصلاح" -> dynamic CTA + placeholder updates
    const returnRadio = screen.getByRole('radio', { name: /عودت جهت اصلاح/ });
    await user.click(returnRadio);
    expect(returnRadio).toBeChecked();
    expect(screen.getByRole('button', { name: 'ثبت عودت جهت اصلاح' })).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText('موارد نیازمند اصلاح را به‌صورت دقیق ثبت کنید…'),
    ).toBeInTheDocument();

    // Select "عدم تأیید" -> danger CTA + rejection placeholder
    const rejectRadio = screen.getByRole('radio', { name: /عدم تأیید/ });
    await user.click(rejectRadio);
    expect(rejectRadio).toBeChecked();
    expect(screen.getByRole('button', { name: 'ثبت عدم تأیید درخواست' })).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText('علت عدم تأیید را به‌صورت مستند و شفاف بنویسید…'),
    ).toBeInTheDocument();
  });

  it('opens the signature modal for reject when only finalOpinion is filled', async () => {
    const opsUser = MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_OPS_EVAL_MGR')!;
    server.use(http.get('/api/v1/auth/me', () => HttpResponse.json(opsUser)));

    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/need-requests/:id" element={<NeedRequestDecisionPage />} />
      </Routes>,
      { locale: 'fa', initialEntries: ['/need-requests/d-101'] },
    );

    expect(await screen.findByText('ضرورت عملیاتی')).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: /عدم تأیید/ }));
    await user.click(screen.getByRole('button', { name: 'ثبت عدم تأیید درخواست' }));
    expect(await screen.findAllByText('تکمیل این فیلد الزامی است.')).toHaveLength(1);

    await user.type(
      screen.getByPlaceholderText('علت عدم تأیید را به‌صورت مستند و شفاف بنویسید…'),
      'عدم تأیید به دلیل عدم انطباق با نیاز عملیاتی',
    );
    await user.click(screen.getByRole('button', { name: 'ثبت عدم تأیید درخواست' }));
    expect(await screen.findByText('تأیید و امضای الکترونیکی')).toBeInTheDocument();
    expect(screen.queryByText('تکمیل این فیلد الزامی است.')).not.toBeInTheDocument();
  });

  it('renders Stage 6 operationsFinalDecision as 2x2 Decision Cards and syncs CTA + SignatureModal banner', async () => {
    const opsUser = MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_OPERATIONS_DEP')!;
    const baseDossier = await (await fetch('/api/v1/need-requests/d-101')).json();
    server.use(
      http.get('/api/v1/auth/me', () => HttpResponse.json(opsUser)),
      http.get('/api/v1/need-requests/d-101', () =>
        HttpResponse.json({
          ...(baseDossier as Record<string, unknown>),
          currentStage: 'FINAL_OPERATIONAL_APPROVAL',
          status: 'IN_PROGRESS',
        }),
      ),
    );

    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/need-requests/:id" element={<NeedRequestDecisionPage />} />
      </Routes>,
      { locale: 'fa', initialEntries: ['/need-requests/d-101'] },
    );

    expect(
      await screen.findByText('بازگشت به: تأیید ساختار معاون طرح و برنامه'),
    ).toBeInTheDocument();
    expect(screen.getByText('بازگشت به: انطباق عملیاتی')).toBeInTheDocument();
    expect(screen.queryByText('نظریه نهایی و تصمیم این واحد')).toBeNull();
    expect(screen.queryByText('نتیجه اقدام')).toBeNull();

    const finalOpinionLabel = screen.getByText('نظریه نهایی / جمع‌بندی معاونت');
    const opsDecisionLabel = screen.getByText('تصمیم نهایی معاون عملیات');
    expect(
      finalOpinionLabel.compareDocumentPosition(opsDecisionLabel) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    // Select RETURN_TO_PLANNING and verify dynamic CTA
    const returnPlanRadio = screen.getByRole('radio', { name: /عودت به معاونت طرح و برنامه/ });
    await user.click(returnPlanRadio);
    expect(returnPlanRadio).toBeChecked();
    expect(
      screen.getByRole('button', { name: 'ثبت عودت به معاونت طرح و برنامه' }),
    ).toBeInTheDocument();
  });

  it('shows the technical liaison return record, then opens document completion', async () => {
    const applicant = MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_APPLICANT_UNIT')!;
    const liaison = MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_LOGISTICS_DEP')!;
    const baseDossier = await (await fetch('/api/v1/need-requests/d-104')).json();
    server.use(
      http.get('/api/v1/auth/me', () => HttpResponse.json(applicant)),
      http.get('/api/v1/need-requests/d-104', () =>
        HttpResponse.json({
          ...(baseDossier as Record<string, unknown>),
          currentStage: 'DOCUMENT_COMPLETION',
          status: 'RETURNED',
          submissions: [
            ...(baseDossier as { submissions: unknown[] }).submissions,
            {
              id: 'sub-104-return',
              stage: 'TECHNICAL_LIAISON_REVIEW',
              revision: 1,
              decision: 'RETURN',
              returnTargetStage: 'TECHNICAL_LIAISON_REVIEW',
              returnSummary: 'پیوست فنی با نیاز مصوب نمی‌خواند.',
              payload: {
                technicalAnnexAligned: 'NEEDS_REVISION',
                technicalNotesAndDiscrepancies: 'مغایرت در برد رادار',
                itemsAndQuantitiesClear: 'YES',
                deliveryCriteriaClear: 'NEEDS_COMPLETION',
                costEstimateBasisSufficient: 'NO',
                finalOpinion: 'پیوست فنی با نیاز مصوب نمی‌خواند.',
                actionResult: 'RETURN_FOR_REVISION',
              },
              actor: {
                userId: liaison.userId,
                fullName: liaison.fullName,
                rankAndTitle: liaison.rankAndTitle,
                roleCode: liaison.roleCode,
                roleLabel: liaison.roleLabel,
              },
              signedAt: '۱۴۰۵/۰۹/۲۶ — ۱۰:۰۰',
            },
          ],
        }),
      ),
    );

    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/need-requests/:id" element={<NeedRequestDecisionPage />} />
      </Routes>,
      { locale: 'fa', initialEntries: ['/need-requests/d-104'] },
    );

    expect(await screen.findByText('صفحه برگشت‌خورده · رابط فنی تخصصی')).toBeInTheDocument();
    expect(screen.getByText('توضیحات فنی و مغایرت‌های احتمالی')).toBeInTheDocument();
    expect(screen.getByText('مغایرت در برد رادار')).toBeInTheDocument();
    expect(screen.getAllByText('پیوست فنی با نیاز مصوب نمی‌خواند.').length).toBeGreaterThan(0);
    expect(screen.queryByText('پرسش‌های تکمیل مدارک و مستندات')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'تکمیل مدارک' }));

    expect(await screen.findByText('پرسش‌های تکمیل مدارک و مستندات')).toBeInTheDocument();
    expect(screen.getAllByText('مغایرت در برد رادار').length).toBeGreaterThan(0);
  });

  it('keeps Stage 7 DOCUMENT_COMPLETION free of Decision Cards and shows docs questions', async () => {
    const applicant = MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_APPLICANT_UNIT')!;
    server.use(http.get('/api/v1/auth/me', () => HttpResponse.json(applicant)));

    renderWithProviders(
      <Routes>
        <Route path="/need-requests/:id" element={<NeedRequestDecisionPage />} />
      </Routes>,
      { locale: 'fa', initialEntries: ['/need-requests/d-103'] },
    );

    expect(await screen.findByText('پرسش‌های تکمیل مدارک و مستندات')).toBeInTheDocument();
    expect(
      screen.getByText(
        'توضیح تحقیقاتی نبودن محصول و تطابق نمونه اولیه ساخته‌شده با پیوست فنی محصول مورد درخواست؟',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('توضیحات تکمیلی یگان متقاضی')).toBeInTheDocument();
    expect(screen.queryByText('نظریه نهایی و تصمیم این واحد')).toBeNull();
    expect(screen.queryByRole('radiogroup')).toBeNull();
  });

  it('validates ALL 7 required fields (including both questions) on Stage 3 empty submit', async () => {
    const opsUser = MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_OPS_COMPLIANCE_MGR')!;
    const baseDossier = await (await fetch('/api/v1/need-requests/d-101')).json();
    server.use(
      http.get('/api/v1/auth/me', () => HttpResponse.json(opsUser)),
      http.get('/api/v1/need-requests/d-101', () =>
        HttpResponse.json({
          ...(baseDossier as Record<string, unknown>),
          currentStage: 'OPERATIONAL_COMPLIANCE',
          status: 'IN_PROGRESS',
        }),
      ),
    );

    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/need-requests/:id" element={<NeedRequestDecisionPage />} />
      </Routes>,
      { locale: 'fa', initialEntries: ['/need-requests/d-101'] },
    );

    expect(await screen.findByText('فرم انطباق عملیاتی معاونت عملیات')).toBeInTheDocument();
    expect(screen.getByText('تعداد مورد نیاز و محل دقیق استفاده محصول چیست؟')).toBeInTheDocument();
    expect(screen.getByText('محل انبار (دپو)')).toBeInTheDocument();
    expect(screen.getByText('محل بهره‌برداری')).toBeInTheDocument();
    // Before entering requiredQuantity, both allocation tables are disabled with a clear prompt
    expect(screen.getAllByText('ابتدا تعداد مورد نیاز را وارد کنید.')).toHaveLength(2);
    expect(screen.getByTestId('depotAllocations-qty-0')).toBeDisabled();
    expect(screen.getByTestId('utilizationAllocations-qty-0')).toBeDisabled();
    expect(screen.getByRole('button', { name: /کپی از محل انبار/ })).toBeDisabled();

    // Entering requiredQuantity enables both tables and shows remaining count
    const reqQtyInput = screen.getByRole('spinbutton', { name: 'تعداد مورد نیاز' });
    await user.type(reqQtyInput, '30');
    expect(screen.getByTestId('depotAllocations-qty-0')).not.toBeDisabled();
    expect(screen.getAllByText('۳۰ باقیمانده (۰ از ۳۰)')).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: /ثبت نظریه و ارجاع/ }));
    expect(await screen.findAllByText('تکمیل این فیلد الزامی است.')).toHaveLength(6);
  });

  it('shows a location error and blocks signing when allocation quantity has no location', async () => {
    const opsUser = MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_OPS_COMPLIANCE_MGR')!;
    const baseDossier = await (await fetch('/api/v1/need-requests/d-101')).json();
    server.use(
      http.get('/api/v1/auth/me', () => HttpResponse.json(opsUser)),
      http.get('/api/v1/need-requests/d-101', () =>
        HttpResponse.json({
          ...(baseDossier as Record<string, unknown>),
          currentStage: 'OPERATIONAL_COMPLIANCE',
          status: 'IN_PROGRESS',
        }),
      ),
    );

    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/need-requests/:id" element={<NeedRequestDecisionPage />} />
      </Routes>,
      { locale: 'fa', initialEntries: ['/need-requests/d-101'] },
    );

    expect(await screen.findByText('محل انبار (دپو)')).toBeInTheDocument();
    const reqQtyInput = screen.getByRole('spinbutton', { name: 'تعداد مورد نیاز' });
    await user.type(reqQtyInput, '10');
    await user.type(screen.getByTestId('depotAllocations-qty-0'), '10');
    await user.type(screen.getByTestId('utilizationAllocations-qty-0'), '10');

    await user.click(screen.getByRole('button', { name: /ثبت نظریه و ارجاع/ }));

    const locationErrors = await screen.findAllByText('انتخاب مکان الزامی است.');
    expect(locationErrors.length).toBeGreaterThanOrEqual(2);
    expect(screen.getByTestId('depotAllocations-loc-0')).toHaveClass('ant-select-status-error');
    expect(screen.getByTestId('utilizationAllocations-loc-0')).toHaveClass(
      'ant-select-status-error',
    );
    const locationFields = screen.getAllByRole('combobox', { name: 'مکان 1' });
    expect(locationFields).toHaveLength(2);
    for (const field of locationFields) {
      expect(field).toHaveAttribute('aria-invalid', 'true');
    }
    expect(screen.queryByText('تأیید و امضای الکترونیکی')).not.toBeInTheDocument();
  });

  it('validates Stage 3 dynamic impact percent ranges (including DETERRENT) and exact allocation sums', () => {
    const valid = stage3InputSchema.safeParse({
      answers: { complianceQ1: 'توضیح انطباق' },
      requiredQuantity: 30,
      depotAllocations: [
        { quantity: 10, location: 'کرمان' },
        { quantity: 10, location: 'تهران' },
        { quantity: 10, location: 'شیراز' },
      ],
      utilizationAllocations: [
        { quantity: 15, location: 'بندرعباس' },
        { quantity: 15, location: 'جاسک' },
      ],
      generalStaffAlignment: 'ALIGNED',
      operationalImportance: 'DETERRENT',
      operationalImpactPercent: '۹۵',
      finalOpinion: 'تأیید کارشناسی',
      actionResult: 'APPROVE_NEXT',
      lockVersion: 3,
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.operationalImpactPercent).toBe(95);
    }

    const outOfRange = stage3InputSchema.safeParse({
      answers: { complianceQ1: 'توضیح انطباق' },
      requiredQuantity: 30,
      depotAllocations: [{ quantity: 30, location: 'تهران' }],
      utilizationAllocations: [{ quantity: 30, location: 'بندرعباس' }],
      generalStaffAlignment: 'ALIGNED',
      operationalImportance: 'DETERRENT',
      operationalImpactPercent: 50,
      finalOpinion: 'تأیید کارشناسی',
      actionResult: 'APPROVE_NEXT',
      lockVersion: 3,
    });
    expect(outOfRange.success).toBe(false);

    const badSum = stage3InputSchema.safeParse({
      answers: { complianceQ1: 'توضیح انطباق' },
      requiredQuantity: 30,
      depotAllocations: [
        { quantity: 10, location: 'کرمان' },
        { quantity: 10, location: 'تهران' },
      ],
      utilizationAllocations: [{ quantity: 30, location: 'شیراز' }],
      generalStaffAlignment: 'ALIGNED',
      operationalImportance: 'LOW_IMPORTANCE',
      operationalImpactPercent: 20,
      finalOpinion: 'تأیید کارشناسی',
      actionResult: 'APPROVE_NEXT',
      lockVersion: 3,
    });
    expect(badSum.success).toBe(false);
  });
});
