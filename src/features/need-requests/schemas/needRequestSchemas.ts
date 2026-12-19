import { z } from 'zod';
import { sokanRoleCodeSchema } from '@/features/auth';

export const urgencySchema = z.enum(['URGENT', 'IMPORTANT', 'NORMAL']);
export type NeedUrgency = z.infer<typeof urgencySchema>;

export const purchaseTypeSchema = z.enum(['DOMESTIC', 'FOREIGN']);
export type PurchaseType = z.infer<typeof purchaseTypeSchema>;

export const domesticSupplierTypeSchema = z.enum([
  'INDUSTRY',
  'PRIVATE_COMPANY',
  'OTHER',
  'FOREIGN_SUPPLIER',
]);
export type DomesticSupplierType = z.infer<typeof domesticSupplierTypeSchema>;

const SUPPLIER_TYPES_BY_PURCHASE = {
  DOMESTIC: ['INDUSTRY', 'PRIVATE_COMPANY', 'OTHER'],
  FOREIGN: ['FOREIGN_SUPPLIER'],
} as const satisfies Record<PurchaseType, readonly DomesticSupplierType[]>;

export function supplierTypesForPurchase(
  purchaseType: PurchaseType,
): readonly DomesticSupplierType[] {
  return SUPPLIER_TYPES_BY_PURCHASE[purchaseType];
}

const DEFAULT_SUPPLIER_BY_PURCHASE: Record<PurchaseType, DomesticSupplierType> = {
  DOMESTIC: 'INDUSTRY',
  FOREIGN: 'FOREIGN_SUPPLIER',
};

export function isSupplierTypeAllowedForPurchase(
  purchaseType: PurchaseType,
  supplierType: DomesticSupplierType,
): boolean {
  return supplierTypesForPurchase(purchaseType).some((item) => item === supplierType);
}

export function coerceSupplierTypeForPurchase(
  purchaseType: PurchaseType,
  supplierType: DomesticSupplierType | null | undefined,
): DomesticSupplierType {
  if (supplierType && isSupplierTypeAllowedForPurchase(purchaseType, supplierType)) {
    return supplierType;
  }
  return DEFAULT_SUPPLIER_BY_PURCHASE[purchaseType];
}

function rejectMismatchedSupplierType(
  value: { purchaseType: PurchaseType; domesticSupplierType: DomesticSupplierType },
  ctx: z.RefinementCtx,
): void {
  if (!isSupplierTypeAllowedForPurchase(value.purchaseType, value.domesticSupplierType)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['domesticSupplierType'],
      message: 'validation.supplierTypeMismatch',
    });
  }
}

export const discoveryChannelSchema = z.enum([
  'INDUSTRY',
  'KNOWLEDGE_BASED',
  'EXHIBITION',
  'EXPERT_REVIEW',
  'OTHER',
]);
export type DiscoveryChannel = z.infer<typeof discoveryChannelSchema>;

export const itemUnitSchema = z.enum([
  'PIECE',
  'DEVICE',
  'CASE',
  'INSTANCE',
  'ITEM',
  'SET',
  'SERIES',
  'PACK',
  'PAIR',
  'RING',
  'BRANCH',
  'METER',
]);
export type ItemUnit = z.infer<typeof itemUnitSchema>;

export const documentTypeSchema = z.enum([
  'TECHNICAL_ANNEX',
  'DISCOVERY_DOCS',
  'COST_ESTIMATE_BASIS',
  'UNIT_OFFICIAL_LETTER',
  'OTHER',
]);
export type NeedDocumentType = z.infer<typeof documentTypeSchema>;

export const costEstimateModeSchema = z.enum(['AUTO_FROM_ITEMS', 'MANUAL', 'UNSPECIFIED']);
export type CostEstimateMode = z.infer<typeof costEstimateModeSchema>;

export const approvalAuthorityLevelSchema = z.enum(['LOGISTICS_DEPUTY', 'LEVEL1_COMMAND', 'BOARD']);
export type ApprovalAuthorityLevel = z.infer<typeof approvalAuthorityLevelSchema>;

/** Canonical 8-stage Phase 1 workflow map (docs/project-document.md v2.1.0) */
export const workflowStageCodeSchema = z.enum([
  'NEED_REGISTRATION',
  'EVALUATION_PRIORITIZATION',
  'OPERATIONAL_COMPLIANCE',
  'STRUCTURE_REVIEW',
  'STRUCTURE_APPROVAL_PLANNING',
  'FINAL_OPERATIONAL_APPROVAL',
  'DOCUMENT_COMPLETION',
  'TECHNICAL_LIAISON_REVIEW',
  'PHASE1_COMPLETED',
]);
export type WorkflowStageCode = z.infer<typeof workflowStageCodeSchema>;

export const dossierStatusSchema = z.enum([
  'DRAFT',
  'IN_PROGRESS',
  'RETURNED',
  'APPROVED',
  'REJECTED',
  'COMPLETED',
  'READY_FOR_CONTRACT',
  'ARCHIVED',
]);
export type DossierStatus = z.infer<typeof dossierStatusSchema>;

export const importanceLevelSchema = z.enum([
  'DETERRENT',
  'CRITICAL',
  'VERY_IMPORTANT',
  'MODERATELY_IMPORTANT',
  'LOW_IMPORTANCE',
]);
export type ImportanceLevel = z.infer<typeof importanceLevelSchema>;

export const priorityRankSchema = z.enum(['P1', 'P2', 'P3', 'P4']);
export type PriorityRank = z.infer<typeof priorityRankSchema>;

export const evaluationDecisionSchema = z.enum(['APPROVE_NEXT', 'RETURN_FOR_REVISION', 'REJECT']);
export type EvaluationDecision = z.infer<typeof evaluationDecisionSchema>;

export const questionAnswerSchema = z.object({
  questionCode: z.string().min(1),
  questionVersion: z.number().int().min(1),
  questionTextSnapshot: z.string().min(1),
  answerText: z.string().trim().max(4000),
});
export type QuestionAnswer = z.infer<typeof questionAnswerSchema>;

export const evaluationDataSchema = z.object({
  operationalNeedLevel: importanceLevelSchema.nullable().optional(),
  missionImportanceLevel: importanceLevelSchema.nullable().optional(),
  suggestedPriorityRank: priorityRankSchema.nullable().optional(),
  evaluationJustification: z.string().trim().max(4000).nullable().optional(),
  finalOpinion: z.string().trim().min(5, 'validation.finalOpinionMin').max(4000),
  decision: evaluationDecisionSchema,
});
export type EvaluationData = z.infer<typeof evaluationDataSchema>;

export type ItemQuantityMessage =
  'validation.quantityPositive' | 'validation.quantityInteger' | 'validation.quantityDecimalPlaces';

const METER_DECIMAL_PLACES = 3;

export function itemQuantityError(unit: ItemUnit, quantity: number): ItemQuantityMessage | null {
  if (!Number.isFinite(quantity) || !(quantity > 0)) {
    return 'validation.quantityPositive';
  }
  if (unit === 'METER') {
    const scaled = quantity * 10 ** METER_DECIMAL_PLACES;
    if (Math.abs(scaled - Math.round(scaled)) > 1e-6) {
      return 'validation.quantityDecimalPlaces';
    }
    return null;
  }
  if (!Number.isInteger(quantity)) {
    return 'validation.quantityInteger';
  }
  return null;
}

function refineItemQuantity(
  value: { quantity?: number | undefined; unit?: ItemUnit | undefined },
  ctx: z.RefinementCtx,
): void {
  if (value.quantity === undefined || value.unit === undefined) {
    if (value.quantity !== undefined && !(value.quantity > 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['quantity'],
        message: 'validation.quantityPositive',
      });
    }
    return;
  }
  const message = itemQuantityError(value.unit, value.quantity);
  if (!message) return;
  ctx.addIssue({
    code: z.ZodIssueCode.custom,
    path: ['quantity'],
    message,
  });
}

const optionalDraftQuantity = z.preprocess(
  (value) => (value === '' || value === null || value === undefined ? undefined : value),
  z.coerce
    .number({
      invalid_type_error: 'validation.quantityPositive',
    })
    .optional(),
);

export const needRequestItemSchema = z
  .object({
    id: z.string().optional(),
    sortOrder: z.number().int().min(1).optional(),
    name: z.string().trim().min(1, 'validation.required').max(300),
    model: z.string().trim().max(120).nullable().optional(),
    partNumber: z.string().trim().max(120).nullable().optional(),
    quantity: z.coerce.number({
      invalid_type_error: 'validation.quantityPositive',
      required_error: 'validation.required',
    }),
    unit: itemUnitSchema,
    unitPriceRial: z.coerce.number().int().min(0).nullable().optional(),
    unitPriceUsd: z.coerce.number().min(0).nullable().optional(),
    specifications: z.string().trim().max(2000).nullable().optional(),
  })
  .superRefine(refineItemQuantity);
export type NeedRequestItem = z.infer<typeof needRequestItemSchema>;

export const needRequestDraftItemSchema = z
  .object({
    id: z.string().optional(),
    sortOrder: z.number().int().min(1).optional(),
    name: z.string().trim().max(300).optional(),
    model: z.string().trim().max(120).nullable().optional(),
    partNumber: z.string().trim().max(120).nullable().optional(),
    quantity: optionalDraftQuantity,
    unit: itemUnitSchema.optional(),
    unitPriceRial: z.coerce.number().int().min(0).nullable().optional(),
    unitPriceUsd: z.coerce.number().min(0).nullable().optional(),
    specifications: z.string().trim().max(2000).nullable().optional(),
  })
  .superRefine(refineItemQuantity);
export type NeedRequestDraftItem = z.infer<typeof needRequestDraftItemSchema>;

export const needRequestAttachmentSchema = z.object({
  fileId: z.string().min(1),
  fileName: z.string().min(1).max(255),
  documentType: documentTypeSchema,
  fileSizeBytes: z
    .number()
    .int()
    .min(0)
    .max(20 * 1024 * 1024),
  mimeType: z.string().min(1),
  stageCode: workflowStageCodeSchema,
  version: z.number().int().min(1),
});
export type NeedRequestAttachment = z.infer<typeof needRequestAttachmentSchema>;

export const stageSubmissionActorSchema = z.object({
  userId: z.string(),
  fullName: z.string(),
  rankAndTitle: z.string(),
  roleCode: sokanRoleCodeSchema,
  roleLabel: z.string(),
  signatureImageUrl: z.string().optional(),
});

export const stageSubmissionSchema = z.object({
  id: z.string(),
  stage: workflowStageCodeSchema,
  revision: z.number().int().min(1),
  decision: z.enum(['SUBMIT', 'APPROVE', 'RETURN', 'REJECT']),
  returnTargetStage: workflowStageCodeSchema.optional(),
  returnSummary: z.string().optional(),
  payload: z.record(z.string(), z.string()),
  evaluationData: evaluationDataSchema.optional(),
  questionAnswers: z.array(questionAnswerSchema).optional(),
  actor: stageSubmissionActorSchema,
  signedAt: z.string(),
});
export type StageSubmission = z.infer<typeof stageSubmissionSchema>;

const needRequestWriteObjectSchema = z.object({
  title: z.string().trim().min(3, 'validation.titleMin').max(300),
  applicantUnitId: z.string().min(1, 'validation.required'),
  requestDomainId: z.string().min(1, 'validation.required'),
  urgency: urgencySchema,
  purchaseType: purchaseTypeSchema,
  domesticSupplierType: domesticSupplierTypeSchema,
  discoveryChannel: discoveryChannelSchema,
  requiredDate: z.string().min(1, 'validation.required'),
  targetUtilizationLocation: z.string().trim().min(1, 'validation.required').max(500),
  initialDescription: z.string().trim().min(5, 'validation.descriptionMin').max(4000),
  discoveryNotes: z.string().trim().max(4000).nullable().optional(),
  necessity: z.string().trim().min(5, 'validation.necessityMin').max(4000),
  estimatedCostRial: z.number().int().min(0).optional(),
  approvalAuthorityLevel: approvalAuthorityLevelSchema,
  items: z.array(needRequestItemSchema).min(1, 'validation.minOneItem'),
  attachments: z.array(needRequestAttachmentSchema).default([]),
});

export const createNeedRequestSchema = needRequestWriteObjectSchema.superRefine(
  rejectMismatchedSupplierType,
);
export type CreateNeedRequestInput = z.infer<typeof createNeedRequestSchema>;

export const evaluationPrioritizationInputSchema = z.object({
  operationalNeedLevel: importanceLevelSchema,
  missionImportanceLevel: importanceLevelSchema,
  suggestedPriorityRank: priorityRankSchema.nullable().optional(),
  evaluationJustification: z.string().trim().min(1, 'validation.required').max(4000),
  finalOpinion: z.string().trim().min(1, 'validation.required').max(4000),
  decision: evaluationDecisionSchema,
  questionAnswers: z.array(questionAnswerSchema).default([]),
  lockVersion: z.number().int().min(1),
});
export type EvaluationPrioritizationInput = z.infer<typeof evaluationPrioritizationInputSchema>;

export const resubmitNeedRequestInputSchema = needRequestWriteObjectSchema
  .extend({
    lockVersion: z.number().int().min(1),
  })
  .superRefine(rejectMismatchedSupplierType);
export type ResubmitNeedRequestInput = z.infer<typeof resubmitNeedRequestInputSchema>;

export const saveNeedRequestDraftSchema = z.object({
  title: z.string().trim().max(300).optional(),
  applicantUnitId: z.string().trim().max(300).optional(),
  requestDomainId: z.string().trim().max(200).optional(),
  urgency: urgencySchema.optional(),
  purchaseType: purchaseTypeSchema.optional(),
  domesticSupplierType: domesticSupplierTypeSchema.optional(),
  discoveryChannel: discoveryChannelSchema.optional(),
  requiredDate: z.string().trim().max(40).optional(),
  targetUtilizationLocation: z.string().trim().max(2000).optional(),
  initialDescription: z.string().trim().max(4000).optional(),
  discoveryNotes: z.string().trim().max(4000).nullable().optional(),
  necessity: z.string().trim().max(4000).optional(),
  estimatedCostRial: z.number().int().min(0).optional(),
  approvalAuthorityLevel: approvalAuthorityLevelSchema.optional(),
  items: z.array(needRequestDraftItemSchema).optional().default([]),
  attachments: z.array(needRequestAttachmentSchema).optional().default([]),
});
export type SaveNeedRequestDraftInput = z.infer<typeof saveNeedRequestDraftSchema>;

export const pendingCancelRequestSchema = z.object({
  status: z.literal('PENDING'),
  reason: z.string(),
  requestedByUserId: z.string(),
  requestedAt: z.string(),
});
export type PendingCancelRequest = z.infer<typeof pendingCancelRequestSchema>;

export const needRequestDossierSchema = z.object({
  id: z.string(),
  recordSeq: z.number().int().min(1),
  trackingCode: z.string(),
  lockVersion: z.number().int().min(1),
  title: z.string(),
  applicantUnitId: z.string(),
  requestDomainId: z.string(),
  purchaseType: purchaseTypeSchema,
  domesticSupplierType: domesticSupplierTypeSchema,
  discoveryChannel: discoveryChannelSchema,
  discoveryNotes: z.string().nullable(),
  targetUtilizationLocation: z.string(),
  initialDescription: z.string(),
  necessity: z.string(),
  createdByUserId: z.string(),
  registeredAt: z.string().min(1),
  stageEnteredAt: z.string().min(1),
  currentStage: workflowStageCodeSchema,
  status: dossierStatusSchema,
  urgency: urgencySchema,
  requiresJahadVerification: z.boolean(),
  estimatedCostRial: z.number().min(0),
  costEstimateMode: costEstimateModeSchema,
  approvalAuthorityLevel: approvalAuthorityLevelSchema.nullable().optional(),
  requiredDate: z.string(),
  reviewDeadline: z.object({
    daysRemaining: z.number().int(),
    isOverdue: z.boolean(),
    label: z.string(),
  }),
  items: z.array(needRequestItemSchema),
  attachments: z.array(needRequestAttachmentSchema),
  submissions: z.array(stageSubmissionSchema),
  draftPayload: saveNeedRequestDraftSchema.nullable().optional(),
  cancelReason: z.string().nullable().optional(),
  cancelRequest: pendingCancelRequestSchema.nullable().optional(),
});
export type NeedRequestDossier = z.infer<typeof needRequestDossierSchema>;

export const needRequestLookupsSchema = z.object({
  applicantUnits: z.array(z.object({ id: z.string(), label: z.string() })),
  requestDomains: z.array(z.object({ id: z.string(), code: z.string(), label: z.string() })),
  utilizationLocations: z.array(z.string()),
  provinces: z.array(z.object({ id: z.string(), label: z.string() })),
  supplierTypes: z
    .array(
      z.object({
        id: z.string(),
        label: z.string(),
        abbreviation: z.string(),
        purchaseType: z.enum(['domestic', 'foreign']),
      }),
    )
    .optional(),
  identificationSources: z.array(z.object({ id: z.string(), label: z.string() })).optional(),
  approvalLevels: z.array(z.object({ id: z.string(), label: z.string() })).optional(),
});
export type NeedRequestLookups = z.infer<typeof needRequestLookupsSchema>;

export const stageDecisionInputSchema = z.object({
  note: z.string().trim().max(4000).optional(),
  lockVersion: z.number().int().min(1),
});
export type StageDecisionInput = z.infer<typeof stageDecisionInputSchema>;

export const cancelNeedRequestInputSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, 'validation.cancelReasonMin')
    .max(2000, 'validation.cancelReasonMax'),
});
export type CancelNeedRequestInput = z.infer<typeof cancelNeedRequestInputSchema>;

export const cancelRequestDecisionSchema = z.object({
  decision: z.enum(['APPROVE', 'REJECT']),
});
export type CancelRequestDecisionInput = z.infer<typeof cancelRequestDecisionSchema>;
