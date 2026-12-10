import { z } from 'zod';
import { sokanRoleCodeSchema } from '@/features/auth';

export const urgencySchema = z.enum(['URGENT', 'IMPORTANT', 'NORMAL']);
export type NeedUrgency = z.infer<typeof urgencySchema>;

export const purchaseTypeSchema = z.enum(['DOMESTIC', 'FOREIGN']);
export type PurchaseType = z.infer<typeof purchaseTypeSchema>;

export const domesticSupplierTypeSchema = z.enum(['INDUSTRY', 'PRIVATE_COMPANY']);
export type DomesticSupplierType = z.infer<typeof domesticSupplierTypeSchema>;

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

export const workflowStageCodeSchema = z.enum([
  'NEED_REGISTRATION',
  'PRIORITY_EVALUATION',
  'OPERATIONAL_REVIEW',
  'STRUCTURE_DESIGN',
  'STRUCTURE_APPROVAL',
  'DOCUMENT_COMPLETION',
  'SUPPLY_DOSSIER_COMMITTEE',
  'JAHAD_VERIFICATION',
  'SUPPORT_COMPLIANCE',
  'READY_FOR_CONTRACT',
  'ARCHIVED_IN_DATABASE',
  'FULFILLED_FROM_STOCK',
]);
export type WorkflowStageCode = z.infer<typeof workflowStageCodeSchema>;

export const dossierStatusSchema = z.enum([
  'DRAFT',
  'IN_PROGRESS',
  'RETURNED',
  'READY_FOR_CONTRACT',
  'CLOSED_BY_STOCK',
  'ARCHIVED',
]);
export type DossierStatus = z.infer<typeof dossierStatusSchema>;

export const needRequestItemSchema = z.object({
  id: z.string().optional(),
  sortOrder: z.number().int().min(1).optional(),
  name: z.string().trim().min(1, 'validation.required').max(300),
  model: z.string().trim().max(120).nullable().optional(),
  partNumber: z.string().trim().max(120).nullable().optional(),
  quantity: z.coerce.number().int().min(1),
  unit: itemUnitSchema,
  unitPriceRial: z.coerce.number().int().min(0).nullable().optional(),
  specifications: z.string().trim().max(2000).nullable().optional(),
});
export type NeedRequestItem = z.infer<typeof needRequestItemSchema>;

export const needRequestAttachmentSchema = z.object({
  fileId: z.string().min(1),
  fileName: z.string().min(1).max(255),
  documentType: documentTypeSchema,
  fileSizeBytes: z.number().int().min(0),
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
  actor: stageSubmissionActorSchema,
  signedAt: z.string(),
  signatureReceiptId: z.string(),
});
export type StageSubmission = z.infer<typeof stageSubmissionSchema>;

export const createNeedRequestSchema = z.object({
  title: z.string().trim().min(3, 'validation.titleMin').max(300),
  applicantUnitId: z.string().min(1, 'validation.required'),
  requestDomainId: z.string().min(1, 'validation.required'),
  urgency: urgencySchema,
  purchaseType: purchaseTypeSchema,
  domesticSupplierType: domesticSupplierTypeSchema.nullable().optional(),
  discoveryChannel: discoveryChannelSchema,
  requiredDate: z.string().min(1, 'validation.required'),
  targetUtilizationLocation: z.string().trim().min(1, 'validation.required').max(500),
  initialDescription: z.string().trim().min(5, 'validation.descriptionMin').max(4000),
  discoveryNotes: z.string().trim().max(4000).nullable().optional(),
  necessity: z.string().trim().min(5, 'validation.necessityMin').max(4000),
  estimatedCostRial: z.number().int().min(0).optional(),
  items: z.array(needRequestItemSchema).min(1, 'validation.minOneItem'),
  attachments: z.array(needRequestAttachmentSchema).default([]),
});
export type CreateNeedRequestInput = z.infer<typeof createNeedRequestSchema>;

export const needRequestDossierSchema = z.object({
  id: z.string(),
  recordSeq: z.number().int().min(1),
  trackingCode: z.string(),
  lockVersion: z.number().int().min(1),
  title: z.string(),
  applicantUnitId: z.string(),
  requestDomainId: z.string(),
  purchaseType: purchaseTypeSchema,
  domesticSupplierType: domesticSupplierTypeSchema.nullable(),
  discoveryChannel: discoveryChannelSchema,
  discoveryNotes: z.string().nullable(),
  targetUtilizationLocation: z.string(),
  initialDescription: z.string(),
  necessity: z.string(),
  createdByUserId: z.string(),
  currentStage: workflowStageCodeSchema,
  status: dossierStatusSchema,
  urgency: urgencySchema,
  requiresJahadVerification: z.boolean(),
  estimatedCostRial: z.number().min(0),
  costEstimateMode: costEstimateModeSchema,
  requiredDate: z.string(),
  reviewDeadline: z.object({
    daysRemaining: z.number().int(),
    isOverdue: z.boolean(),
    label: z.string(),
    isEscalated: z.boolean(),
  }),
  items: z.array(needRequestItemSchema),
  attachments: z.array(needRequestAttachmentSchema),
  submissions: z.array(stageSubmissionSchema),
});
export type NeedRequestDossier = z.infer<typeof needRequestDossierSchema>;

export const needRequestLookupsSchema = z.object({
  applicantUnits: z.array(z.object({ id: z.string(), label: z.string() })),
  requestDomains: z.array(z.object({ id: z.string(), code: z.string(), label: z.string() })),
  utilizationLocations: z.array(z.string()),
});
export type NeedRequestLookups = z.infer<typeof needRequestLookupsSchema>;

export const stageDecisionInputSchema = z.object({
  note: z.string().trim().max(4000).optional(),
  lockVersion: z.number().int().min(1),
});
export type StageDecisionInput = z.infer<typeof stageDecisionInputSchema>;
