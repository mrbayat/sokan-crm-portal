import type { SokanRoleCode } from '@/features/auth';
import { DEFAULT_REQUEST_DOMAIN_ID } from '../data/requestDomains';
import {
  isSupplierTypeAllowedForPurchase,
  needRequestItemSchema,
  type CancelRequestDecisionInput,
  type CreateNeedRequestInput,
  type DiscoveryChannel,
  type DomesticSupplierType,
  type NeedRequestDossier,
  type NeedRequestItem,
  type NeedUrgency,
  type PendingCancelRequest,
  type PurchaseType,
  saveNeedRequestDraftSchema,
  type SaveNeedRequestDraftInput,
  type StageSubmission,
} from '../schemas/needRequestSchemas';
import { buildTrackingCode, computeItemsHybridCost } from '../utils/needRequestFormatters';
import { computeReviewDeadline } from '../utils/reviewDeadline';

export interface LifecycleActor {
  userId: string;
  fullName: string;
  rankAndTitle: string;
  roleCode: SokanRoleCode;
  roleLabel: string;
  signatureImageUrl?: string | undefined;
  organizationUnit: string;
}

export type LifecycleFailure = { ok: false; status: 403 | 409; detail: string };

const SHELL_URGENCY: NeedUrgency = 'NORMAL';
const SHELL_PURCHASE: PurchaseType = 'DOMESTIC';
const SHELL_SUPPLIER: DomesticSupplierType = 'INDUSTRY';
const SHELL_CHANNEL: DiscoveryChannel = 'OTHER';

function laterStageActed(dossier: Pick<NeedRequestDossier, 'submissions'>): boolean {
  return dossier.submissions.some((submission) => submission.stage !== 'NEED_REGISTRATION');
}

function shellSupplier(
  purchaseType: PurchaseType,
  supplier: DomesticSupplierType | null | undefined,
): DomesticSupplierType {
  if (supplier && isSupplierTypeAllowedForPurchase(purchaseType, supplier)) {
    return supplier;
  }
  return purchaseType === 'FOREIGN' ? 'FOREIGN_SUPPLIER' : SHELL_SUPPLIER;
}

function projectItems(
  items: SaveNeedRequestDraftInput['items'],
  idPrefix: string,
): NeedRequestItem[] {
  const stored: NeedRequestItem[] = [];
  items.forEach((item, index) => {
    const name = item.name?.trim() ?? '';
    if (!name || item.unit === undefined || item.quantity === undefined) return;
    const parsed = needRequestItemSchema.safeParse({
      ...item,
      name,
      quantity: item.quantity,
      unit: item.unit,
    });
    if (!parsed.success) return;
    stored.push({
      ...parsed.data,
      id: parsed.data.id ?? `${idPrefix}-${index + 1}`,
      sortOrder: index + 1,
    });
  });
  return stored;
}

function registrationSubmission(
  dossierId: string,
  revision: number,
  title: string,
  applicantUnitId: string,
  location: string,
  actor: LifecycleActor,
  signedAt: string,
  kind: 'submit' | 'resubmit',
): StageSubmission {
  return {
    id: `sub-${dossierId}-reg-${revision}`,
    stage: 'NEED_REGISTRATION',
    revision,
    decision: 'SUBMIT',
    payload:
      kind === 'resubmit'
        ? {
            عنوان: title,
            'یگان متقاضی': applicantUnitId,
            'نوع ارسال': 'ارسال مجدد پس از اصلاح',
          }
        : {
            عنوان: title,
            'یگان متقاضی': applicantUnitId,
            'محل دقیق بهره‌برداری': location,
          },
    actor: {
      userId: actor.userId,
      fullName: actor.fullName,
      rankAndTitle: actor.rankAndTitle,
      roleCode: actor.roleCode,
      roleLabel: actor.roleLabel,
      ...(actor.signatureImageUrl ? { signatureImageUrl: actor.signatureImageUrl } : {}),
    },
    signedAt,
  };
}

export function issueTrackingCode(input: {
  purchaseType?: PurchaseType | undefined;
  domesticSupplierType?: DomesticSupplierType | undefined;
  requestDomainId?: string | undefined;
  seqNumber: number;
}): string {
  const purchaseType = input.purchaseType ?? SHELL_PURCHASE;
  return buildTrackingCode({
    purchaseType,
    domesticSupplierType: shellSupplier(purchaseType, input.domesticSupplierType),
    requestDomainId: input.requestDomainId?.trim() || DEFAULT_REQUEST_DOMAIN_ID,
    seqNumber: input.seqNumber,
  });
}

export function mergeDraftInput(
  previous: SaveNeedRequestDraftInput | null | undefined,
  raw: unknown,
): { ok: true; input: SaveNeedRequestDraftInput } | { ok: false } {
  const base: Record<string, unknown> = { ...(previous ?? {}) };
  if (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) {
    for (const [key, value] of Object.entries(raw)) {
      if (value !== undefined) base[key] = value;
    }
  }
  const parsed = saveNeedRequestDraftSchema.safeParse(base);
  if (!parsed.success) return { ok: false };
  return { ok: true, input: parsed.data };
}

export function buildDraftDossier(args: {
  existing: NeedRequestDossier | null;
  input: SaveNeedRequestDraftInput;
  actor: LifecycleActor;
  seqNumber: number;
  nowIso: string;
}): { ok: true; dossier: NeedRequestDossier } | LifecycleFailure {
  const { existing, input, actor, seqNumber, nowIso } = args;
  if (actor.roleCode !== 'ROLE_APPLICANT_UNIT') {
    return { ok: false, status: 403, detail: 'تنها یگان متقاضی می‌تواند پیش‌نویس ذخیره کند.' };
  }
  if (existing && existing.createdByUserId !== actor.userId) {
    return { ok: false, status: 403, detail: 'تنها مالک پیش‌نویس می‌تواند آن را به‌روز کند.' };
  }
  if (existing && existing.status !== 'DRAFT') {
    return { ok: false, status: 409, detail: 'فقط پرونده پیش‌نویس قابل ذخیرهٔ مجدد است.' };
  }

  const purchaseType = input.purchaseType ?? existing?.purchaseType ?? SHELL_PURCHASE;
  const applicantUnitId =
    input.applicantUnitId?.trim() ||
    actor.organizationUnit.trim() ||
    existing?.applicantUnitId ||
    '';
  const id = existing?.id ?? `d-${seqNumber}`;
  const items = projectItems(input.items, `itm-${id}`);
  const costInfo = computeItemsHybridCost(items, input.estimatedCostRial ?? 0);
  const urgency = input.urgency ?? existing?.urgency ?? SHELL_URGENCY;
  const stageEnteredAt = existing?.stageEnteredAt ?? nowIso;

  const dossier: NeedRequestDossier = {
    id,
    recordSeq: existing?.recordSeq ?? seqNumber,
    trackingCode:
      existing?.trackingCode ??
      issueTrackingCode({
        purchaseType: input.purchaseType,
        domesticSupplierType: input.domesticSupplierType,
        requestDomainId: input.requestDomainId,
        seqNumber,
      }),
    lockVersion: existing ? existing.lockVersion + 1 : 1,
    title: input.title ?? existing?.title ?? '',
    applicantUnitId,
    requestDomainId: input.requestDomainId?.trim() || existing?.requestDomainId || '',
    purchaseType,
    domesticSupplierType: shellSupplier(
      purchaseType,
      input.domesticSupplierType ?? existing?.domesticSupplierType,
    ),
    discoveryChannel: input.discoveryChannel ?? existing?.discoveryChannel ?? SHELL_CHANNEL,
    discoveryNotes:
      input.discoveryNotes !== undefined
        ? input.discoveryNotes
        : (existing?.discoveryNotes ?? null),
    targetUtilizationLocation:
      input.targetUtilizationLocation ?? existing?.targetUtilizationLocation ?? '',
    initialDescription: input.initialDescription ?? existing?.initialDescription ?? '',
    necessity: input.necessity ?? existing?.necessity ?? '',
    createdByUserId: existing?.createdByUserId ?? actor.userId,
    registeredAt: existing?.registeredAt ?? nowIso,
    stageEnteredAt,
    currentStage: 'NEED_REGISTRATION',
    status: 'DRAFT',
    urgency,
    requiresJahadVerification: false,
    estimatedCostRial: costInfo.totalCostRial,
    costEstimateMode: costInfo.mode,
    approvalAuthorityLevel:
      input.approvalAuthorityLevel ?? existing?.approvalAuthorityLevel ?? null,
    requiredDate: input.requiredDate ?? existing?.requiredDate ?? '',
    reviewDeadline: computeReviewDeadline({
      urgency,
      stageEnteredAt,
      status: 'DRAFT',
      currentStage: 'NEED_REGISTRATION',
      now: nowIso,
    }),
    items,
    attachments: input.attachments,
    submissions: [],
    draftPayload: input,
    cancelReason: null,
    cancelRequest: null,
  };

  return { ok: true, dossier };
}

export function submitDraftDossier(args: {
  existing: NeedRequestDossier;
  input: CreateNeedRequestInput;
  actor: LifecycleActor;
  nowIso: string;
  signedAtLabel: string;
}): { ok: true; dossier: NeedRequestDossier } | LifecycleFailure {
  const { existing, input, actor, nowIso, signedAtLabel } = args;
  if (actor.roleCode !== 'ROLE_APPLICANT_UNIT' || existing.createdByUserId !== actor.userId) {
    return { ok: false, status: 403, detail: 'تنها مالک پیش‌نویس می‌تواند آن را ارسال نهایی کند.' };
  }
  if (existing.status !== 'DRAFT' || existing.currentStage !== 'NEED_REGISTRATION') {
    return { ok: false, status: 409, detail: 'فقط پیش‌نویس ثبت‌نشده قابل ارسال نهایی است.' };
  }

  const applicantUnitId = actor.organizationUnit.trim();
  const costInfo = computeItemsHybridCost(input.items, input.estimatedCostRial ?? 0);
  const dossier: NeedRequestDossier = {
    ...existing,
    trackingCode: existing.trackingCode,
    lockVersion: existing.lockVersion + 1,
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
    urgency: input.urgency,
    estimatedCostRial: costInfo.totalCostRial,
    costEstimateMode: costInfo.mode,
    approvalAuthorityLevel: input.approvalAuthorityLevel,
    requiredDate: input.requiredDate,
    stageEnteredAt: nowIso,
    currentStage: 'EVALUATION_PRIORITIZATION',
    status: 'IN_PROGRESS',
    reviewDeadline: computeReviewDeadline({
      urgency: input.urgency,
      stageEnteredAt: nowIso,
      status: 'IN_PROGRESS',
      currentStage: 'EVALUATION_PRIORITIZATION',
      now: nowIso,
    }),
    items: input.items.map((item, index) => ({
      ...item,
      id: item.id ?? `itm-${existing.id}-${index + 1}`,
      sortOrder: index + 1,
    })),
    attachments: input.attachments,
    submissions: [
      registrationSubmission(
        existing.id,
        1,
        input.title,
        applicantUnitId,
        input.targetUtilizationLocation,
        actor,
        signedAtLabel,
        'submit',
      ),
    ],
    draftPayload: null,
    cancelReason: null,
    cancelRequest: null,
  };

  return { ok: true, dossier };
}

export type CancelPlan = { kind: 'pending'; reason: string } | LifecycleFailure;

export function planCancel(
  dossier: NeedRequestDossier,
  actorUserId: string,
  reason: string,
): CancelPlan {
  if (dossier.createdByUserId !== actorUserId) {
    return { ok: false, status: 403, detail: 'تنها مالک پرونده می‌تواند لغو را ثبت کند.' };
  }
  if (dossier.status === 'ARCHIVED') {
    return { ok: false, status: 409, detail: 'پرونده بایگانی شده است.' };
  }
  if (dossier.cancelRequest?.status === 'PENDING') {
    return { ok: false, status: 409, detail: 'درخواست لغو این پرونده در انتظار تأیید است.' };
  }
  if (dossier.status === 'DRAFT') {
    return { ok: false, status: 409, detail: 'پیش‌نویس لغو نمی‌شود.' };
  }
  if (laterStageActed(dossier)) {
    return {
      ok: false,
      status: 409,
      detail: 'مرحله بعد اقدام ثبت کرده است و لغو ممکن نیست.',
    };
  }
  if (
    dossier.status === 'REJECTED' ||
    dossier.status === 'COMPLETED' ||
    dossier.status === 'CLOSED_BY_STOCK' ||
    dossier.status === 'READY_FOR_CONTRACT'
  ) {
    return { ok: false, status: 409, detail: 'پرونده در وضعیتی نیست که لغو شود.' };
  }
  return { kind: 'pending', reason };
}

export function applyCancel(
  dossier: NeedRequestDossier,
  plan: Exclude<CancelPlan, LifecycleFailure>,
  actor: LifecycleActor,
  nowIso: string,
): NeedRequestDossier {
  const cancelRequest: PendingCancelRequest = {
    status: 'PENDING',
    reason: plan.reason,
    requestedByUserId: actor.userId,
    requestedAt: nowIso,
  };
  return {
    ...dossier,
    cancelRequest,
    cancelReason: null,
    lockVersion: dossier.lockVersion + 1,
  };
}

export function planCancelDecision(
  dossier: NeedRequestDossier,
  roleCode: SokanRoleCode,
  decision: CancelRequestDecisionInput['decision'],
): { kind: 'approve' | 'reject' } | LifecycleFailure {
  if (roleCode !== 'ROLE_OPS_EVAL_MGR') {
    return {
      ok: false,
      status: 403,
      detail: 'تنها مدیر ارزیاب عملیات می‌تواند درخواست لغو را تأیید یا رد کند.',
    };
  }
  if (dossier.cancelRequest?.status !== 'PENDING') {
    return { ok: false, status: 409, detail: 'درخواست لغو معلقی برای این پرونده نیست.' };
  }
  return { kind: decision === 'APPROVE' ? 'approve' : 'reject' };
}

export function applyCancelDecision(
  dossier: NeedRequestDossier,
  kind: 'approve' | 'reject',
  nowIso: string,
): NeedRequestDossier {
  if (kind === 'reject') {
    return {
      ...dossier,
      cancelRequest: null,
      lockVersion: dossier.lockVersion + 1,
    };
  }
  const reason = dossier.cancelRequest?.reason ?? dossier.cancelReason ?? '';
  return {
    ...dossier,
    status: 'ARCHIVED',
    cancelReason: reason,
    cancelRequest: null,
    lockVersion: dossier.lockVersion + 1,
    reviewDeadline: computeReviewDeadline({
      urgency: dossier.urgency,
      stageEnteredAt: dossier.stageEnteredAt,
      status: 'ARCHIVED',
      currentStage: dossier.currentStage,
      now: nowIso,
    }),
  };
}

export function ownerCancelMode(
  dossier: Pick<NeedRequestDossier, 'status' | 'createdByUserId' | 'submissions' | 'cancelRequest'>,
  userId: string | null | undefined,
): 'request' | null {
  if (!userId || dossier.createdByUserId !== userId) return null;
  if (
    dossier.cancelRequest?.status === 'PENDING' ||
    dossier.status === 'ARCHIVED' ||
    dossier.status === 'DRAFT'
  ) {
    return null;
  }
  if (
    dossier.status === 'REJECTED' ||
    dossier.status === 'COMPLETED' ||
    dossier.status === 'CLOSED_BY_STOCK' ||
    dossier.status === 'READY_FOR_CONTRACT'
  ) {
    return null;
  }
  if (laterStageActed(dossier)) return null;
  return 'request';
}

export function canDecideCancelRequest(
  dossier: Pick<NeedRequestDossier, 'cancelRequest'>,
  roleCode: SokanRoleCode | null | undefined,
): boolean {
  return roleCode === 'ROLE_OPS_EVAL_MGR' && dossier.cancelRequest?.status === 'PENDING';
}
