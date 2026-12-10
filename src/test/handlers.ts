import { http, HttpResponse } from 'msw';
import { MOCK_SOKAN_USERS, type MockSokanUser } from '@/features/auth/data/mockUsers';
import {
  INITIAL_NEED_REQUEST_DOSSIERS,
  MOCK_NEED_REQUEST_LOOKUPS,
} from '@/features/need-requests/data/mockNeedRequests';
import {
  createNeedRequestSchema,
  stageDecisionInputSchema,
  type NeedRequestDossier,
  type WorkflowStageCode,
} from '@/features/need-requests/schemas/needRequestSchemas';
import {
  buildTrackingCode,
  computeItemsHybridCost,
  normalizeDigits,
} from '@/features/need-requests/utils/needRequestFormatters';

const SESSION_KEY = 'sokan.mock.userId';

let mockDossiers: NeedRequestDossier[] = structuredClone(INITIAL_NEED_REQUEST_DOSSIERS);
let nextRecordSeq = INITIAL_NEED_REQUEST_DOSSIERS.length + 1;
let memorySessionUserId: string | null = null;

export function resetSokanMockStore(): void {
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
    return HttpResponse.json(mockDossiers);
  }),

  http.get('/api/v1/need-requests/:id', ({ params }) => {
    const found = mockDossiers.find((d) => d.id === params.id);
    if (!found) {
      return HttpResponse.json(
        { title: 'Not Found', status: 404, detail: 'پرونده مورد نظر یافت نشد.' },
        { status: 404 },
      );
    }
    return HttpResponse.json(found);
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
    const seq = nextRecordSeq++;
    const trackingCode = buildTrackingCode({
      purchaseType: input.purchaseType,
      domesticSupplierType: input.domesticSupplierType ?? null,
      requestDomainId: input.requestDomainId,
      seqNumber: seq,
    });

    const costInfo = computeItemsHybridCost(input.items, input.estimatedCostRial ?? 0);
    const newId = `d-${Date.now()}`;

    const created: NeedRequestDossier = {
      id: newId,
      recordSeq: seq,
      trackingCode,
      lockVersion: 1,
      title: input.title,
      applicantUnitId: input.applicantUnitId,
      requestDomainId: input.requestDomainId,
      purchaseType: input.purchaseType,
      domesticSupplierType: input.domesticSupplierType ?? null,
      discoveryChannel: input.discoveryChannel,
      discoveryNotes: input.discoveryNotes ?? null,
      targetUtilizationLocation: input.targetUtilizationLocation,
      initialDescription: input.initialDescription,
      necessity: input.necessity,
      createdByUserId: actor.userId,
      currentStage: 'PRIORITY_EVALUATION',
      status: 'IN_PROGRESS',
      urgency: input.urgency,
      requiresJahadVerification: false,
      estimatedCostRial: costInfo.totalCostRial,
      costEstimateMode: costInfo.mode,
      requiredDate: input.requiredDate,
      reviewDeadline: {
        daysRemaining: 5,
        isOverdue: false,
        label: '۵ روز باقی‌مانده',
        isEscalated: false,
      },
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
            'یگان متقاضی': input.applicantUnitId,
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
          signatureReceiptId: `SIG-1405-${Math.floor(1000 + Math.random() * 9000)}`,
        },
      ],
    };

    mockDossiers = [created, ...mockDossiers];
    return HttpResponse.json(created, { status: 201 });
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

    const actor = getCurrentMockUser() ?? MOCK_SOKAN_USERS[1]!;
    const nextMap: Partial<Record<WorkflowStageCode, WorkflowStageCode>> = {
      PRIORITY_EVALUATION: 'OPERATIONAL_REVIEW',
      OPERATIONAL_REVIEW: 'STRUCTURE_DESIGN',
      STRUCTURE_DESIGN: 'STRUCTURE_APPROVAL',
      STRUCTURE_APPROVAL: 'DOCUMENT_COMPLETION',
      DOCUMENT_COMPLETION: 'SUPPLY_DOSSIER_COMMITTEE',
      SUPPLY_DOSSIER_COMMITTEE: current.requiresJahadVerification
        ? 'JAHAD_VERIFICATION'
        : 'SUPPORT_COMPLIANCE',
      JAHAD_VERIFICATION: 'SUPPORT_COMPLIANCE',
      SUPPORT_COMPLIANCE: 'READY_FOR_CONTRACT',
    };

    const nextStage = nextMap[current.currentStage] ?? 'READY_FOR_CONTRACT';
    const updated: NeedRequestDossier = {
      ...current,
      lockVersion: current.lockVersion + 1,
      currentStage: nextStage,
      status: nextStage === 'READY_FOR_CONTRACT' ? 'READY_FOR_CONTRACT' : 'IN_PROGRESS',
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
          signatureReceiptId: `SIG-1405-${Math.floor(1000 + Math.random() * 9000)}`,
        },
      ],
    };

    mockDossiers = mockDossiers.map((d, i) => (i === idx ? updated : d));
    return HttpResponse.json(updated);
  }),
];
