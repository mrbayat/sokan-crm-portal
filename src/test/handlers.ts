import { http, HttpResponse } from 'msw';
import { MOCK_SOKAN_USERS, type MockSokanUser } from '@/features/auth/data/mockUsers';
import {
  clearPersistedMockDossiers,
  INITIAL_NEED_REQUEST_DOSSIERS,
  loadPersistedMockDossiers,
  MOCK_NEED_REQUEST_LOOKUPS,
  savePersistedMockDossiers,
} from '@/features/need-requests/data/mockNeedRequests';
import {
  cancelNeedRequestInputSchema,
  cancelRequestDecisionSchema,
  createNeedRequestSchema,
  resubmitNeedRequestInputSchema,
  stageDecisionInputSchema,
  type NeedRequestDossier,
  type StageSubmission,
  type WorkflowStageCode,
} from '@/features/need-requests/schemas/needRequestSchemas';
import {
  STAGE_SCHEMA_BY_CODE,
  STAGE_SLUG_BY_CODE,
  type ActionablePhase1StageCode,
  type Stage2Input,
} from '@/features/need-requests/schemas/stageWorkflowSchemas';
import {
  applyCancel,
  applyCancelDecision,
  buildDraftDossier,
  mergeDraftInput,
  planCancel,
  planCancelDecision,
  submitDraftDossier,
  type LifecycleActor,
} from '@/features/need-requests/services/needRequestLifecycle';
import { StageQuestionsService } from '@/features/need-requests/services/stageQuestionsService';
import {
  buildTrackingCode,
  computeItemsHybridCost,
  normalizeDigits,
  STAGE_MAP,
} from '@/features/need-requests/utils/needRequestFormatters';
import {
  computeReviewDeadline,
  withLiveReviewDeadline,
} from '@/features/need-requests/utils/reviewDeadline';
import { buildStagePayloadRecord } from '@/features/need-requests/utils/stageSubmissionDisplay';

const SESSION_KEY = 'sokan.mock.userId';

let mockDossiers: NeedRequestDossier[] = loadPersistedMockDossiers();
let nextRecordSeq = mockDossiers.reduce((max, d) => Math.max(max, d.recordSeq), 0) + 1;
let memorySessionUserId: string | null = null;

function setMockDossiers(next: NeedRequestDossier[]): void {
  mockDossiers = next;
  savePersistedMockDossiers(next);
}

export function resetSokanMockStore(): void {
  clearPersistedMockDossiers();
  mockDossiers = structuredClone(INITIAL_NEED_REQUEST_DOSSIERS);
  nextRecordSeq = INITIAL_NEED_REQUEST_DOSSIERS.length + 1;
  memorySessionUserId = null;
  if (typeof window !== 'undefined') {
    window.sessionStorage.removeItem(SESSION_KEY);
  }
}

function getCurrentMockUser(): MockSokanUser | null {
  const stored = typeof window !== 'undefined' ? window.sessionStorage.getItem(SESSION_KEY) : null;
  const targetId = stored ?? memorySessionUserId;
  if (!targetId) return null;
  return MOCK_SOKAN_USERS.find((u) => u.userId === targetId) ?? null;
}

function setCurrentMockUser(userId: string | null): void {
  memorySessionUserId = userId;
  if (typeof window !== 'undefined') {
    if (userId) {
      window.sessionStorage.setItem(SESSION_KEY, userId);
    } else {
      window.sessionStorage.removeItem(SESSION_KEY);
    }
  }
}

function unitFromProfile(actor: MockSokanUser): string | null {
  const unit = actor.organizationUnit.trim();
  return unit.length > 0 ? unit : null;
}

function problem(status: number, title: string, detail: string) {
  return HttpResponse.json({ title, status, detail }, { status });
}

function toLifecycleActor(actor: MockSokanUser): LifecycleActor {
  return {
    userId: actor.userId,
    fullName: actor.fullName,
    rankAndTitle: actor.rankAndTitle,
    roleCode: actor.roleCode,
    roleLabel: actor.roleLabel,
    signatureImageUrl: actor.signatureImageUrl,
    organizationUnit: actor.organizationUnit,
  };
}

const DRAFT_SIGNED_AT = '۱۴۰۵/۰۹/۲۶ — ۱۲:۰۰';

function sanitizeUser(u: MockSokanUser) {
  return {
    id: u.id,
    userId: u.userId,
    username: u.username,
    name: u.name,
    fullName: u.fullName,
    personnelCode: u.personnelCode,
    rankAndTitle: u.rankAndTitle,
    roleCode: u.roleCode,
    roleLabel: u.roleLabel,
    organizationUnit: u.organizationUnit,
    signatureImageUrl: u.signatureImageUrl,
  };
}

export const handlers = [
  http.get('/api/v1/health', () => {
    return HttpResponse.json({ status: 'ok' });
  }),

  http.post('/api/v1/auth/login', async ({ request }) => {
    const body = (await request.json().catch(() => ({}))) as {
      username?: string;
      password?: string;
    };
    const rawU = normalizeDigits((body.username ?? '').trim()).toLowerCase();
    const pass = body.password ?? '';
    const matched = MOCK_SOKAN_USERS.find(
      (u) => (u.username.toLowerCase() === rawU || u.personnelCode === rawU) && u.password === pass,
    );
    if (!matched) {
      return HttpResponse.json(
        {
          title: 'Unauthorized',
          status: 401,
          detail: 'نام کاربری یا گذرواژه نامعتبر است.',
        },
        { status: 401 },
      );
    }
    setCurrentMockUser(matched.userId);
    return HttpResponse.json(sanitizeUser(matched));
  }),

  http.get('/api/v1/auth/me', () => {
    const user = getCurrentMockUser();
    if (!user) {
      return HttpResponse.json({ title: 'Unauthorized', status: 401 }, { status: 401 });
    }
    return HttpResponse.json(sanitizeUser(user));
  }),

  http.post('/api/v1/auth/logout', () => {
    setCurrentMockUser(null);
    return new HttpResponse(null, { status: 204 });
  }),

  http.get('/api/v1/lookups/need-request-options', () => {
    return HttpResponse.json(MOCK_NEED_REQUEST_LOOKUPS);
  }),

  http.get('/api/v1/need-requests', () => {
    return HttpResponse.json(mockDossiers.map((d) => withLiveReviewDeadline(d)));
  }),

  http.get('/api/v1/need-requests/:id', ({ params }) => {
    const found = mockDossiers.find((d) => d.id === params.id);
    if (!found) {
      return HttpResponse.json(
        { title: 'Not Found', status: 404, detail: 'پرونده مورد نظر یافت نشد.' },
        { status: 404 },
      );
    }
    return HttpResponse.json(withLiveReviewDeadline(found));
  }),

  http.post('/api/v1/need-requests', async ({ request }) => {
    const raw = await request.json().catch(() => null);
    const parsed = createNeedRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return HttpResponse.json(
        {
          title: 'Validation Failed',
          status: 422,
          detail: 'اطلاعات فرم نامعتبر است.',
        },
        { status: 422 },
      );
    }

    const input = parsed.data;
    const actor = getCurrentMockUser() ?? MOCK_SOKAN_USERS[0]!;
    const applicantUnitId = unitFromProfile(actor);
    if (!applicantUnitId) {
      return HttpResponse.json(
        {
          title: 'Validation Failed',
          status: 422,
          detail: 'یگان سازمانی در پروفایل کاربر ثبت نشده است.',
        },
        { status: 422 },
      );
    }
    const seq = nextRecordSeq++;
    const trackingCode = buildTrackingCode({
      purchaseType: input.purchaseType,
      domesticSupplierType: input.domesticSupplierType,
      requestDomainId: input.requestDomainId,
      seqNumber: seq,
    });

    const costInfo = computeItemsHybridCost(input.items, input.estimatedCostRial ?? 0);
    const newId = `d-${Date.now()}`;
    const nowIso = new Date().toISOString();

    const created: NeedRequestDossier = {
      id: newId,
      recordSeq: seq,
      trackingCode,
      lockVersion: 1,
      title: input.title,
      applicantUnitId,
      requestDomainId: input.requestDomainId,
      purchaseType: input.purchaseType,
      domesticSupplierType: input.domesticSupplierType,
      discoveryChannel: input.discoveryChannel,
      discoveryNotes: input.discoveryNotes ?? null,
      targetUtilizationLocation: input.targetUtilizationLocation,
      initialDescription: input.initialDescription,
      necessity: input.necessity,
      createdByUserId: actor.userId,
      registeredAt: nowIso,
      stageEnteredAt: nowIso,
      currentStage: 'EVALUATION_PRIORITIZATION',
      status: 'IN_PROGRESS',
      urgency: input.urgency,
      requiresJahadVerification: false,
      estimatedCostRial: costInfo.totalCostRial,
      costEstimateMode: costInfo.mode,
      approvalAuthorityLevel: input.approvalAuthorityLevel,
      requiredDate: input.requiredDate,
      reviewDeadline: computeReviewDeadline({
        urgency: input.urgency,
        stageEnteredAt: nowIso,
        status: 'IN_PROGRESS',
        currentStage: 'EVALUATION_PRIORITIZATION',
        now: nowIso,
      }),
      items: input.items.map((item, idx) => ({
        ...item,
        id: item.id ?? `itm-${newId}-${idx + 1}`,
        sortOrder: idx + 1,
      })),
      attachments: input.attachments,
      submissions: [
        {
          id: `sub-${newId}-1`,
          stage: 'NEED_REGISTRATION',
          revision: 1,
          decision: 'SUBMIT',
          payload: {
            عنوان: input.title,
            'یگان متقاضی': applicantUnitId,
            'محل دقیق بهره‌برداری': input.targetUtilizationLocation,
          },
          actor: {
            userId: actor.userId,
            fullName: actor.fullName,
            rankAndTitle: actor.rankAndTitle,
            roleCode: actor.roleCode,
            roleLabel: actor.roleLabel,
            signatureImageUrl: actor.signatureImageUrl,
          },
          signedAt: '۱۴۰۵/۰۹/۲۰ — ۱۰:۳۰',
        },
      ],
    };

    setMockDossiers([created, ...mockDossiers]);
    return HttpResponse.json(created, { status: 201 });
  }),

  http.post('/api/v1/need-requests/draft', async ({ request }) => {
    const actor = getCurrentMockUser();
    if (!actor) {
      return problem(401, 'Unauthorized', 'احراز هویت الزامی است.');
    }
    const raw = await request.json().catch(() => ({}));
    const merged = mergeDraftInput(null, raw);
    if (!merged.ok) {
      return problem(422, 'Validation Failed', 'پیش‌نویس نامعتبر است.');
    }
    const seq = nextRecordSeq;
    const built = buildDraftDossier({
      existing: null,
      input: merged.input,
      actor: toLifecycleActor(actor),
      seqNumber: seq,
      nowIso: new Date().toISOString(),
    });
    if (!built.ok) {
      return problem(built.status, built.status === 403 ? 'Forbidden' : 'Conflict', built.detail);
    }
    nextRecordSeq += 1;
    setMockDossiers([built.dossier, ...mockDossiers]);
    return HttpResponse.json(built.dossier, { status: 201 });
  }),

  http.patch('/api/v1/need-requests/:id/draft', async ({ params, request }) => {
    const actor = getCurrentMockUser();
    if (!actor) {
      return problem(401, 'Unauthorized', 'احراز هویت الزامی است.');
    }
    const idx = mockDossiers.findIndex((dossier) => dossier.id === params.id);
    if (idx === -1) {
      return problem(404, 'Not Found', 'پرونده مورد نظر یافت نشد.');
    }
    const current = mockDossiers[idx]!;
    const raw = await request.json().catch(() => ({}));
    const merged = mergeDraftInput(current.draftPayload, raw);
    if (!merged.ok) {
      return problem(422, 'Validation Failed', 'پیش‌نویس نامعتبر است.');
    }
    const built = buildDraftDossier({
      existing: current,
      input: merged.input,
      actor: toLifecycleActor(actor),
      seqNumber: current.recordSeq,
      nowIso: new Date().toISOString(),
    });
    if (!built.ok) {
      return problem(built.status, built.status === 403 ? 'Forbidden' : 'Conflict', built.detail);
    }
    setMockDossiers(
      mockDossiers.map((dossier, index) => (index === idx ? built.dossier : dossier)),
    );
    return HttpResponse.json(built.dossier);
  }),

  http.post('/api/v1/need-requests/:id/submit', async ({ params, request }) => {
    const actor = getCurrentMockUser();
    if (!actor) {
      return problem(401, 'Unauthorized', 'احراز هویت الزامی است.');
    }
    const idx = mockDossiers.findIndex((dossier) => dossier.id === params.id);
    if (idx === -1) {
      return problem(404, 'Not Found', 'پرونده مورد نظر یافت نشد.');
    }
    const raw = await request.json().catch(() => null);
    const parsed = createNeedRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return problem(422, 'Validation Failed', 'اطلاعات فرم نامعتبر است.');
    }
    const submitted = submitDraftDossier({
      existing: mockDossiers[idx]!,
      input: parsed.data,
      actor: toLifecycleActor(actor),
      nowIso: new Date().toISOString(),
      signedAtLabel: DRAFT_SIGNED_AT,
    });
    if (!submitted.ok) {
      return problem(
        submitted.status,
        submitted.status === 403 ? 'Forbidden' : 'Conflict',
        submitted.detail,
      );
    }
    setMockDossiers(
      mockDossiers.map((dossier, index) => (index === idx ? submitted.dossier : dossier)),
    );
    return HttpResponse.json(submitted.dossier);
  }),

  http.post('/api/v1/need-requests/:id/cancel', async ({ params, request }) => {
    const actor = getCurrentMockUser();
    if (!actor) {
      return problem(401, 'Unauthorized', 'احراز هویت الزامی است.');
    }
    const idx = mockDossiers.findIndex((dossier) => dossier.id === params.id);
    if (idx === -1) {
      return problem(404, 'Not Found', 'پرونده مورد نظر یافت نشد.');
    }
    const raw = await request.json().catch(() => null);
    const parsed = cancelNeedRequestInputSchema.safeParse(raw);
    if (!parsed.success) {
      return problem(422, 'Validation Failed', 'علت لغو نامعتبر است.');
    }
    const current = mockDossiers[idx]!;
    const plan = planCancel(current, actor.userId, parsed.data.reason);
    if ('ok' in plan) {
      return problem(plan.status, plan.status === 403 ? 'Forbidden' : 'Conflict', plan.detail);
    }
    const nowIso = new Date().toISOString();
    const updated = applyCancel(current, plan, toLifecycleActor(actor), nowIso);
    setMockDossiers(mockDossiers.map((dossier, index) => (index === idx ? updated : dossier)));
    return HttpResponse.json(updated);
  }),

  http.post('/api/v1/need-requests/:id/cancel-decision', async ({ params, request }) => {
    const actor = getCurrentMockUser();
    if (!actor) {
      return problem(401, 'Unauthorized', 'احراز هویت الزامی است.');
    }
    const idx = mockDossiers.findIndex((dossier) => dossier.id === params.id);
    if (idx === -1) {
      return problem(404, 'Not Found', 'پرونده مورد نظر یافت نشد.');
    }
    const raw = await request.json().catch(() => null);
    const parsed = cancelRequestDecisionSchema.safeParse(raw);
    if (!parsed.success) {
      return problem(422, 'Validation Failed', 'تصمیم لغو نامعتبر است.');
    }
    const current = mockDossiers[idx]!;
    const plan = planCancelDecision(current, actor.roleCode, parsed.data.decision);
    if ('ok' in plan) {
      return problem(plan.status, plan.status === 403 ? 'Forbidden' : 'Conflict', plan.detail);
    }
    const updated = applyCancelDecision(current, plan.kind, new Date().toISOString());
    setMockDossiers(mockDossiers.map((dossier, index) => (index === idx ? updated : dossier)));
    return HttpResponse.json(updated);
  }),

  http.post('/api/v1/need-requests/:id/stages/:stageSlug', async ({ params, request }) => {
    const actor = getCurrentMockUser();
    if (!actor) {
      return HttpResponse.json(
        { title: 'Unauthorized', status: 401, detail: 'احراز هویت الزامی است.' },
        { status: 401 },
      );
    }

    const stageSlug = String(params.stageSlug ?? '');
    const stageEntry = (
      Object.entries(STAGE_SLUG_BY_CODE) as [ActionablePhase1StageCode, string][]
    ).find(([, slug]) => slug === stageSlug);

    if (!stageEntry) {
      return HttpResponse.json(
        { title: 'Not Found', status: 404, detail: 'مرحله مورد نظر یافت نشد.' },
        { status: 404 },
      );
    }

    const stageCode = stageEntry[0];
    const stageMeta = STAGE_MAP[stageCode];
    if (!stageMeta || actor.roleCode !== stageMeta.role) {
      return HttpResponse.json(
        {
          title: 'Forbidden',
          status: 403,
          detail: `تنها نقش «${stageMeta?.roleLabel ?? stageCode}» مجاز به ثبت اقدام در این مرحله است.`,
        },
        { status: 403 },
      );
    }

    const idx = mockDossiers.findIndex((d) => d.id === params.id);
    if (idx === -1) {
      return HttpResponse.json(
        { title: 'Not Found', status: 404, detail: 'پرونده مورد نظر یافت نشد.' },
        { status: 404 },
      );
    }

    const current = mockDossiers[idx]!;
    if (stageMeta.isRequesterAction && current.createdByUserId !== actor.userId) {
      return HttpResponse.json(
        {
          title: 'Forbidden',
          status: 403,
          detail: 'تنها مالک پرونده می‌تواند در این مرحله اقدام کند.',
        },
        { status: 403 },
      );
    }
    if (
      current.currentStage !== stageCode ||
      current.status === 'REJECTED' ||
      current.status === 'COMPLETED'
    ) {
      return HttpResponse.json(
        {
          title: 'Conflict',
          status: 409,
          detail: 'پرونده در وضعیت قابل اقدام برای این مرحله قرار ندارد.',
        },
        { status: 409 },
      );
    }

    const raw = await request.json().catch(() => null);
    const schema = STAGE_SCHEMA_BY_CODE[stageCode];
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      const errors = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return HttpResponse.json(
        {
          title: 'Validation Failed',
          status: 422,
          detail: 'اطلاعات فرم نامعتبر است. تکمیل فیلدهای اجباری الزامی است.',
          errors,
        },
        { status: 422 },
      );
    }

    const data = parsed.data as Record<string, unknown> & { lockVersion: number };
    if (data.lockVersion !== current.lockVersion) {
      return HttpResponse.json(
        {
          title: 'Conflict',
          status: 409,
          detail: 'پرونده توسط کاربر دیگری تغییر یافته است. لطفاً صفحه را تازه‌سازی کنید.',
        },
        { status: 409 },
      );
    }

    const prevStageSubs = current.submissions.filter((s) => s.stage === stageCode);
    const nextRevision = prevStageSubs.length
      ? Math.max(...prevStageSubs.map((s) => s.revision)) + 1
      : 1;

    let nextStage: WorkflowStageCode;
    let nextStatus: NeedRequestDossier['status'];
    let subDecision: StageSubmission['decision'];
    let returnTargetStage: WorkflowStageCode | undefined;
    let returnSummary: string | undefined;

    const actionResult = String(data['actionResult'] ?? 'APPROVE_NEXT');
    const finalOpinion =
      typeof data['finalOpinion'] === 'string' ? data['finalOpinion'] : undefined;

    if (stageCode === 'FINAL_OPERATIONAL_APPROVAL') {
      const opsDecision = String(data['operationsFinalDecision'] ?? 'APPROVE_TO_UNIT');
      if (opsDecision === 'APPROVE_TO_UNIT') {
        nextStage = 'DOCUMENT_COMPLETION';
        nextStatus = 'APPROVED';
        subDecision = 'APPROVE';
      } else if (opsDecision === 'RETURN_TO_PLANNING') {
        nextStage = 'STRUCTURE_APPROVAL_PLANNING';
        nextStatus = 'RETURNED';
        subDecision = 'RETURN';
        returnTargetStage = 'STRUCTURE_APPROVAL_PLANNING';
        returnSummary = finalOpinion;
      } else if (opsDecision === 'RETURN_TO_COMPLIANCE') {
        nextStage = 'OPERATIONAL_COMPLIANCE';
        nextStatus = 'RETURNED';
        subDecision = 'RETURN';
        returnTargetStage = 'OPERATIONAL_COMPLIANCE';
        returnSummary = finalOpinion;
      } else {
        nextStage = 'FINAL_OPERATIONAL_APPROVAL';
        nextStatus = 'REJECTED';
        subDecision = 'REJECT';
      }
    } else if (stageCode === 'DOCUMENT_COMPLETION') {
      const latestReturn = [...current.submissions].reverse().find((s) => s.decision === 'RETURN');
      const reentryStage =
        current.status === 'RETURNED' && latestReturn
          ? latestReturn.returnTargetStage &&
            latestReturn.returnTargetStage !== 'DOCUMENT_COMPLETION'
            ? latestReturn.returnTargetStage
            : latestReturn.stage
          : null;
      nextStage = reentryStage ?? 'TECHNICAL_LIAISON_REVIEW';
      nextStatus = 'IN_PROGRESS';
      subDecision = 'SUBMIT';
    } else if (stageCode === 'TECHNICAL_LIAISON_REVIEW') {
      if (actionResult === 'RETURN_FOR_REVISION') {
        nextStage = 'DOCUMENT_COMPLETION';
        nextStatus = 'RETURNED';
        subDecision = 'RETURN';
        returnTargetStage = stageCode;
        returnSummary = finalOpinion;
      } else if (actionResult === 'REJECT') {
        nextStage = stageCode;
        nextStatus = 'REJECTED';
        subDecision = 'REJECT';
      } else {
        nextStage = 'PHASE1_COMPLETED';
        nextStatus = 'COMPLETED';
        subDecision = 'APPROVE';
      }
    } else {
      const forwardMap: Partial<Record<ActionablePhase1StageCode, WorkflowStageCode>> = {
        EVALUATION_PRIORITIZATION: 'OPERATIONAL_COMPLIANCE',
        OPERATIONAL_COMPLIANCE: 'STRUCTURE_REVIEW',
        STRUCTURE_REVIEW: 'STRUCTURE_APPROVAL_PLANNING',
        STRUCTURE_APPROVAL_PLANNING: 'FINAL_OPERATIONAL_APPROVAL',
      };
      if (actionResult === 'APPROVE_NEXT') {
        nextStage = forwardMap[stageCode] ?? 'PHASE1_COMPLETED';
        nextStatus = 'IN_PROGRESS';
        subDecision = 'APPROVE';
      } else if (actionResult === 'RETURN_FOR_REVISION') {
        nextStage = 'NEED_REGISTRATION';
        nextStatus = 'RETURNED';
        subDecision = 'RETURN';
        returnTargetStage = stageCode;
        returnSummary = finalOpinion;
      } else {
        nextStage = stageCode;
        nextStatus = 'REJECTED';
        subDecision = 'REJECT';
      }
    }

    const stageEnteredAt = new Date().toISOString();

    const payloadRecord = buildStagePayloadRecord(stageCode, data);

    const rawAnswers = (data['answers'] ?? {}) as Record<string, string | undefined>;
    const questionAnswers = StageQuestionsService.buildQuestionSnapshots(stageCode, rawAnswers);

    let evaluationData: StageSubmission['evaluationData'];
    if (stageCode === 'EVALUATION_PRIORITIZATION') {
      const stage2 = data as Stage2Input;
      evaluationData = {
        operationalNeedLevel: stage2.operationalNeedLevel,
        missionImportanceLevel: stage2.missionImportanceLevel,
        suggestedPriorityRank: stage2.suggestedPriorityRank ?? null,
        evaluationJustification: stage2.evaluationJustification,
        finalOpinion: stage2.finalOpinion,
        decision: stage2.actionResult,
      };
    }

    const newAttachments =
      stageCode === 'DOCUMENT_COMPLETION' && Array.isArray(data['attachments'])
        ? (data['attachments'] as NeedRequestDossier['attachments']).map((att) => ({
            ...att,
            stageCode: 'DOCUMENT_COMPLETION' as WorkflowStageCode,
          }))
        : [];

    const submission: StageSubmission = {
      id: `sub-${current.id}-${stageSlug}-${nextRevision}-${Date.now()}`,
      stage: stageCode,
      revision: nextRevision,
      decision: subDecision,
      ...(returnTargetStage ? { returnTargetStage } : {}),
      ...(returnSummary ? { returnSummary } : {}),
      payload: payloadRecord,
      ...(evaluationData ? { evaluationData } : {}),
      ...(questionAnswers.length > 0 ? { questionAnswers } : {}),
      actor: {
        userId: actor.userId,
        fullName: actor.fullName,
        rankAndTitle: actor.rankAndTitle,
        roleCode: actor.roleCode,
        roleLabel: actor.roleLabel,
        signatureImageUrl: actor.signatureImageUrl,
      },
      signedAt: '۱۴۰۵/۰۹/۲۱ — ۱۱:۱۵',
    };

    const updated: NeedRequestDossier = {
      ...current,
      lockVersion: current.lockVersion + 1,
      currentStage: nextStage,
      status: nextStatus,
      stageEnteredAt,
      reviewDeadline: computeReviewDeadline({
        urgency: current.urgency,
        stageEnteredAt,
        status: nextStatus,
        currentStage: nextStage,
        now: stageEnteredAt,
      }),
      attachments:
        newAttachments.length > 0
          ? [...current.attachments, ...newAttachments]
          : current.attachments,
      submissions: [...current.submissions, submission],
    };

    setMockDossiers(mockDossiers.map((d, i) => (i === idx ? updated : d)));
    return HttpResponse.json(updated);
  }),

  http.post('/api/v1/need-requests/:id/resubmit', async ({ params, request }) => {
    const actor = getCurrentMockUser();
    if (!actor) {
      return HttpResponse.json(
        { title: 'Unauthorized', status: 401, detail: 'احراز هویت الزامی است.' },
        { status: 401 },
      );
    }
    if (actor.roleCode !== 'ROLE_APPLICANT_UNIT') {
      return HttpResponse.json(
        { title: 'Forbidden', status: 403, detail: 'تنها یگان متقاضی مجاز به ارسال مجدد است.' },
        { status: 403 },
      );
    }

    const idx = mockDossiers.findIndex((d) => d.id === params.id);
    if (idx === -1) {
      return HttpResponse.json(
        { title: 'Not Found', status: 404, detail: 'پرونده مورد نظر یافت نشد.' },
        { status: 404 },
      );
    }

    const current = mockDossiers[idx]!;
    if (current.createdByUserId !== actor.userId) {
      return HttpResponse.json(
        {
          title: 'Forbidden',
          status: 403,
          detail: 'تنها مالک پرونده می‌تواند ارسال مجدد کند.',
        },
        { status: 403 },
      );
    }
    if (current.currentStage !== 'NEED_REGISTRATION' || current.status !== 'RETURNED') {
      return HttpResponse.json(
        {
          title: 'Conflict',
          status: 409,
          detail: 'تنها پرونده‌های عودت‌شده به گام ثبت نیاز قابل ارسال مجدد هستند.',
        },
        { status: 409 },
      );
    }

    const raw = await request.json().catch(() => null);
    const parsed = resubmitNeedRequestInputSchema.safeParse(raw);
    if (!parsed.success) {
      return HttpResponse.json(
        { title: 'Validation Failed', status: 422, detail: 'اطلاعات اصلاحی نامعتبر است.' },
        { status: 422 },
      );
    }
    if (parsed.data.lockVersion !== current.lockVersion) {
      return HttpResponse.json(
        {
          title: 'Conflict',
          status: 409,
          detail: 'پرونده توسط کاربر دیگری تغییر یافته است. لطفاً صفحه را تازه‌سازی کنید.',
        },
        { status: 409 },
      );
    }

    const prevRegSubs = current.submissions.filter((s) => s.stage === 'NEED_REGISTRATION');
    const nextRevision = prevRegSubs.length
      ? Math.max(...prevRegSubs.map((s) => s.revision)) + 1
      : 1;

    const input = parsed.data;
    const applicantUnitId = unitFromProfile(actor);
    if (!applicantUnitId) {
      return HttpResponse.json(
        {
          title: 'Validation Failed',
          status: 422,
          detail: 'یگان سازمانی در پروفایل کاربر ثبت نشده است.',
        },
        { status: 422 },
      );
    }
    const latestReturn = [...current.submissions].reverse().find((s) => s.decision === 'RETURN');
    const reentryStage =
      latestReturn?.returnTargetStage && latestReturn.returnTargetStage !== 'NEED_REGISTRATION'
        ? latestReturn.returnTargetStage
        : latestReturn?.stage && latestReturn.stage !== 'NEED_REGISTRATION'
          ? latestReturn.stage
          : 'EVALUATION_PRIORITIZATION';
    const costInfo = computeItemsHybridCost(input.items, input.estimatedCostRial ?? 0);
    const stageEnteredAt = new Date().toISOString();

    const updated: NeedRequestDossier = {
      ...current,
      trackingCode: current.trackingCode,
      lockVersion: current.lockVersion + 1,
      title: input.title,
      applicantUnitId,
      requestDomainId: input.requestDomainId,
      urgency: input.urgency,
      purchaseType: input.purchaseType,
      domesticSupplierType: input.domesticSupplierType,
      discoveryChannel: input.discoveryChannel,
      discoveryNotes: input.discoveryNotes ?? null,
      requiredDate: input.requiredDate,
      targetUtilizationLocation: input.targetUtilizationLocation,
      initialDescription: input.initialDescription,
      necessity: input.necessity,
      estimatedCostRial: costInfo.totalCostRial,
      costEstimateMode: costInfo.mode,
      approvalAuthorityLevel: input.approvalAuthorityLevel,
      items: input.items.map((item, idx) => ({
        ...item,
        id: item.id ?? `itm-${current.id}-r${nextRevision}-${idx + 1}`,
        sortOrder: idx + 1,
      })),
      attachments:
        input.attachments.length > 0
          ? input.attachments.map((att) => ({
              ...att,
              stageCode: 'NEED_REGISTRATION' as WorkflowStageCode,
            }))
          : current.attachments,
      currentStage: reentryStage,
      status: 'IN_PROGRESS',
      stageEnteredAt,
      reviewDeadline: computeReviewDeadline({
        urgency: input.urgency,
        stageEnteredAt,
        status: 'IN_PROGRESS',
        currentStage: reentryStage,
        now: stageEnteredAt,
      }),
      submissions: [
        ...current.submissions,
        {
          id: `sub-${current.id}-reg-${nextRevision}-${Date.now()}`,
          stage: 'NEED_REGISTRATION',
          revision: nextRevision,
          decision: 'SUBMIT',
          payload: {
            عنوان: input.title,
            'یگان متقاضی': applicantUnitId,
            'نوع ارسال': 'ارسال مجدد پس از اصلاح',
          },
          actor: {
            userId: actor.userId,
            fullName: actor.fullName,
            rankAndTitle: actor.rankAndTitle,
            roleCode: actor.roleCode,
            roleLabel: actor.roleLabel,
            signatureImageUrl: actor.signatureImageUrl,
          },
          signedAt: '۱۴۰۵/۰۹/۲۲ — ۰۹:۱۰',
        },
      ],
    };

    setMockDossiers(mockDossiers.map((d, i) => (i === idx ? updated : d)));
    return HttpResponse.json(updated);
  }),

  http.post('/api/v1/need-requests/:id/decisions', async ({ params, request }) => {
    const idx = mockDossiers.findIndex((d) => d.id === params.id);
    if (idx === -1) {
      return HttpResponse.json(
        { title: 'Not Found', status: 404, detail: 'پرونده یافت نشد.' },
        { status: 404 },
      );
    }

    const raw = await request.json().catch(() => null);
    const parsed = stageDecisionInputSchema.safeParse(raw);
    if (!parsed.success) {
      return HttpResponse.json({ title: 'Validation Failed', status: 422 }, { status: 422 });
    }

    const current = mockDossiers[idx]!;
    if (parsed.data.lockVersion !== current.lockVersion) {
      return HttpResponse.json(
        {
          title: 'Conflict',
          status: 409,
          detail: 'پرونده توسط کاربر دیگری تغییر یافته است. لطفاً صفحه را تازه‌سازی کنید.',
        },
        { status: 409 },
      );
    }

    const actor =
      getCurrentMockUser() ??
      MOCK_SOKAN_USERS.find((u) => u.roleCode === 'ROLE_OPS_EVAL_MGR') ??
      MOCK_SOKAN_USERS[0]!;
    const nextMap: Partial<Record<WorkflowStageCode, WorkflowStageCode>> = {
      EVALUATION_PRIORITIZATION: 'OPERATIONAL_COMPLIANCE',
      OPERATIONAL_COMPLIANCE: 'STRUCTURE_REVIEW',
      STRUCTURE_REVIEW: 'STRUCTURE_APPROVAL_PLANNING',
      STRUCTURE_APPROVAL_PLANNING: 'FINAL_OPERATIONAL_APPROVAL',
      FINAL_OPERATIONAL_APPROVAL: 'DOCUMENT_COMPLETION',
      DOCUMENT_COMPLETION: 'TECHNICAL_LIAISON_REVIEW',
      TECHNICAL_LIAISON_REVIEW: 'PHASE1_COMPLETED',
    };

    const nextStage = nextMap[current.currentStage] ?? 'PHASE1_COMPLETED';
    const nextStatus = nextStage === 'PHASE1_COMPLETED' ? 'READY_FOR_CONTRACT' : 'IN_PROGRESS';
    const stageEnteredAt = new Date().toISOString();
    const updated: NeedRequestDossier = {
      ...current,
      lockVersion: current.lockVersion + 1,
      currentStage: nextStage,
      status: nextStatus,
      stageEnteredAt,
      reviewDeadline: computeReviewDeadline({
        urgency: current.urgency,
        stageEnteredAt,
        status: nextStatus,
        currentStage: nextStage,
        now: stageEnteredAt,
      }),
      submissions: [
        ...current.submissions,
        {
          id: `sub-${Date.now()}`,
          stage: current.currentStage,
          revision: 1,
          decision: 'APPROVE',
          payload: {
            نظریه: parsed.data.note?.trim() || 'تأیید کارشناسی',
          },
          actor: {
            userId: actor.userId,
            fullName: actor.fullName,
            rankAndTitle: actor.rankAndTitle,
            roleCode: actor.roleCode,
            roleLabel: actor.roleLabel,
            signatureImageUrl: actor.signatureImageUrl,
          },
          signedAt: '۱۴۰۵/۰۹/۲۰ — ۱۰:۴۵',
        },
      ],
    };

    setMockDossiers(mockDossiers.map((d, i) => (i === idx ? updated : d)));
    return HttpResponse.json(updated);
  }),
];
