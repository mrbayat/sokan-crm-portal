import { z } from 'zod';
import { needRequestAttachmentSchema } from './needRequestSchemas';
import { normalizeDigits } from '../utils/needRequestFormatters';

/** Shared actionResult enum for stages 2, 3, 4, 5, 8 (stage 6 uses operationsFinalDecision) */
export const actionResultSchema = z.enum(['APPROVE_NEXT', 'RETURN_FOR_REVISION', 'REJECT']);
export type ActionResult = z.infer<typeof actionResultSchema>;

/** Stage 2 enums */
export const stage2ImportanceSchema = z.enum([
  'DETERRENT',
  'CRITICAL',
  'VERY_IMPORTANT',
  'MODERATELY_IMPORTANT',
  'LOW_IMPORTANCE',
]);
export const stage2PrioritySchema = z.enum(['P1', 'P2', 'P3', 'P4']);

/** Stage 3 enums & exact impact percent ranges */
export const generalStaffAlignmentSchema = z.enum(['ALIGNED', 'NOT_ALIGNED', 'NEEDS_REVISION']);
export const stage3ImportanceSchema = z.enum([
  'LOW_IMPORTANCE',
  'IMPORTANT',
  'VERY_IMPORTANT',
  'CRITICAL',
  'DETERRENT',
]);
export type Stage3Importance = z.infer<typeof stage3ImportanceSchema>;

export const STAGE3_IMPACT_RANGE_BY_IMPORTANCE: Record<
  Stage3Importance,
  { min: number; max: number }
> = {
  LOW_IMPORTANCE: { min: 10, max: 30 },
  IMPORTANT: { min: 20, max: 50 },
  VERY_IMPORTANT: { min: 50, max: 70 },
  CRITICAL: { min: 70, max: 85 },
  DETERRENT: { min: 85, max: 100 },
};

export const allocationRowSchema = z.object({
  quantity: z.coerce.number().int('validation.invalid').min(1, 'validation.required'),
  location: z.string().trim().min(1, 'phase1.step3.validation.locationRequired').max(300),
});
export type AllocationRow = z.infer<typeof allocationRowSchema>;

/** Stage 5 enums */
export const yesNoRevisionSchema = z.enum(['YES', 'NO', 'NEEDS_REVISION']);

/** Stage 6 enums */
export const approvalResultSchema = z.enum(['APPROVED', 'NOT_APPROVED', 'NEEDS_REVISION']);
export const operationsFinalDecisionSchema = z.enum([
  'APPROVE_TO_UNIT',
  'RETURN_TO_PLANNING',
  'RETURN_TO_COMPLIANCE',
  'REJECT',
]);
export type OperationsFinalDecision = z.infer<typeof operationsFinalDecisionSchema>;

/** Stage 8 enums */
export const yesNoCompletionSchema = z.enum(['YES', 'NO', 'NEEDS_COMPLETION']);

const requiredText = z.string().trim().min(1, 'validation.required').max(4000);

/** Stage 2: EVALUATION_PRIORITIZATION (10 fields — suggestedPriorityRank optional, NO file upload) */
export const stage2InputSchema = z.object({
  operationalNeedLevel: stage2ImportanceSchema,
  missionImportanceLevel: stage2ImportanceSchema,
  suggestedPriorityRank: stage2PrioritySchema.nullable().optional(),
  evaluationJustification: requiredText,
  answers: z.object({
    evalQ1: requiredText,
    evalQ2: requiredText,
    evalQ3: requiredText,
    evalQ4: requiredText,
  }),
  finalOpinion: requiredText,
  actionResult: actionResultSchema,
  lockVersion: z.number().int().min(1),
});
export type Stage2Input = z.infer<typeof stage2InputSchema>;

/** Stage 3: OPERATIONAL_COMPLIANCE (NO file upload; structured allocations & dynamic impact range) */
export const stage3InputSchema = z
  .object({
    answers: z.object({
      complianceQ1: requiredText,
      complianceQ2: z.string().trim().max(4000).optional(),
    }),
    requiredQuantity: z.coerce
      .number()
      .int('validation.invalid')
      .min(1, 'phase1.step3.validation.requiredQuantityMin'),
    depotAllocations: z.array(allocationRowSchema).min(1, 'phase1.step3.validation.depotRequired'),
    utilizationAllocations: z
      .array(allocationRowSchema)
      .min(1, 'phase1.step3.validation.utilizationRequired'),
    generalStaffAlignment: generalStaffAlignmentSchema,
    operationalImportance: stage3ImportanceSchema,
    operationalImpactPercent: z.preprocess(
      (v) => (typeof v === 'string' ? normalizeDigits(v).trim() : v),
      z.coerce
        .number()
        .finite('validation.invalid')
        .min(0, 'validation.invalid')
        .max(100, 'validation.invalid'),
    ),
    finalOpinion: requiredText,
    actionResult: actionResultSchema,
    lockVersion: z.number().int().min(1),
  })
  .superRefine((data, ctx) => {
    const range = STAGE3_IMPACT_RANGE_BY_IMPORTANCE[data.operationalImportance];
    if (data.operationalImpactPercent < range.min || data.operationalImpactPercent > range.max) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['operationalImpactPercent'],
        message: 'phase1.step3.validation.impactOutOfRange',
      });
    }

    const depotSum = data.depotAllocations.reduce(
      (acc, row) => acc + (Number(row.quantity) || 0),
      0,
    );
    if (depotSum !== data.requiredQuantity) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['depotAllocations'],
        message: 'phase1.step3.validation.depotSumMismatch',
      });
    }

    const utilSum = data.utilizationAllocations.reduce(
      (acc, row) => acc + (Number(row.quantity) || 0),
      0,
    );
    if (utilSum !== data.requiredQuantity) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['utilizationAllocations'],
        message: 'phase1.step3.validation.utilizationSumMismatch',
      });
    }
  });
export type Stage3Input = z.infer<typeof stage3InputSchema>;

/** Stage 4: STRUCTURE_REVIEW — structure questions are required only when requiresStructure is YES */
export const yesNoSchema = z.enum(['YES', 'NO']);

const STAGE4_DETAIL_PATHS = [
  'designedStructureSummary',
  'structureApprovalRef',
  'proposedDeploymentLocation',
  'proposedOrganization',
] as const;

export const stage4InputSchema = z
  .object({
    requiresStructure: yesNoSchema.default('YES'),
    structureExistsInSystem: yesNoSchema.default('YES'),
    designedStructureSummary: z.string().trim().max(4000).default(''),
    structureApprovalRef: z.string().trim().max(300).default(''),
    proposedDeploymentLocation: z.string().trim().max(500).default(''),
    proposedOrganization: z.string().trim().max(4000).default(''),
    finalOpinion: requiredText,
    actionResult: actionResultSchema,
    lockVersion: z.number().int().min(1),
  })
  .superRefine((data, ctx) => {
    if (data.requiresStructure !== 'YES') return;
    for (const path of STAGE4_DETAIL_PATHS) {
      if (!data[path]) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [path],
          message: 'validation.required',
        });
      }
    }
  });
export type Stage4Input = z.infer<typeof stage4InputSchema>;

/** Stage 5: STRUCTURE_APPROVAL_PLANNING (5 fields — NO file upload) */
export const stage5InputSchema = z.object({
  coversOperationalNeed: yesNoRevisionSchema,
  beneficiaryAndDeploymentConfirm: requiredText,
  planningDeputyOpinion: requiredText,
  finalOpinion: requiredText,
  actionResult: actionResultSchema,
  lockVersion: z.number().int().min(1),
});
export type Stage5Input = z.infer<typeof stage5InputSchema>;

/** Stage 6: FINAL_OPERATIONAL_APPROVAL (6 fields — NO common actionResult; routing via operationsFinalDecision) */
export const stage6InputSchema = z.object({
  complianceApprovalResult: approvalResultSchema,
  complianceApprovalOpinion: requiredText,
  structureApprovalResult: approvalResultSchema,
  structureApprovalOpinion: requiredText,
  finalOpinion: requiredText,
  operationsFinalDecision: operationsFinalDecisionSchema,
  lockVersion: z.number().int().min(1),
});
export type Stage6Input = z.infer<typeof stage6InputSchema>;

/** Stage 7: DOCUMENT_COMPLETION (4 required docsQs + optional notes/files — NO finalOpinion, NO actionResult) */
export const stage7InputSchema = z.object({
  answers: z.object({
    docsQ1: requiredText,
    docsQ2: requiredText,
    docsQ3: requiredText,
    docsQ4: requiredText,
  }),
  supplementaryNotes: z.string().trim().max(4000).optional(),
  attachments: z.array(needRequestAttachmentSchema).default([]),
  lockVersion: z.number().int().min(1),
});
export type Stage7Input = z.infer<typeof stage7InputSchema>;

/** Stage 8: TECHNICAL_LIAISON_REVIEW (7 fields — NO file upload) */
export const stage8InputSchema = z.object({
  technicalAnnexAligned: yesNoRevisionSchema,
  technicalNotesAndDiscrepancies: requiredText,
  itemsAndQuantitiesClear: yesNoCompletionSchema,
  deliveryCriteriaClear: yesNoCompletionSchema,
  costEstimateBasisSufficient: yesNoCompletionSchema,
  finalOpinion: requiredText,
  actionResult: actionResultSchema,
  lockVersion: z.number().int().min(1),
});
export type Stage8Input = z.infer<typeof stage8InputSchema>;

const rejectFinalOpinionSchema = z
  .object({
    finalOpinion: requiredText,
    lockVersion: z.number().int().min(1),
  })
  .passthrough();

function isRejectDecisionPayload(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return record.actionResult === 'REJECT' || record.operationsFinalDecision === 'REJECT';
}

function copyIssues(ctx: z.RefinementCtx, error: z.ZodError): void {
  for (const issue of error.issues) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: issue.message,
      path: issue.path,
    });
  }
}

function withRejectFinalOpinionOnly<T extends z.ZodTypeAny>(schema: T): z.ZodTypeAny {
  return z.any().transform((value, ctx) => {
    if (isRejectDecisionPayload(value)) {
      const parsed = rejectFinalOpinionSchema.safeParse(value);
      if (!parsed.success) {
        copyIssues(ctx, parsed.error);
        return z.NEVER;
      }
      return parsed.data;
    }

    const parsed = schema.safeParse(value);
    if (!parsed.success) {
      copyIssues(ctx, parsed.error);
      return z.NEVER;
    }
    return parsed.data;
  });
}

export const STAGE_SCHEMA_BY_CODE: Record<
  | 'EVALUATION_PRIORITIZATION'
  | 'OPERATIONAL_COMPLIANCE'
  | 'STRUCTURE_REVIEW'
  | 'STRUCTURE_APPROVAL_PLANNING'
  | 'FINAL_OPERATIONAL_APPROVAL'
  | 'DOCUMENT_COMPLETION'
  | 'TECHNICAL_LIAISON_REVIEW',
  z.ZodTypeAny
> = {
  EVALUATION_PRIORITIZATION: withRejectFinalOpinionOnly(stage2InputSchema),
  OPERATIONAL_COMPLIANCE: withRejectFinalOpinionOnly(stage3InputSchema),
  STRUCTURE_REVIEW: withRejectFinalOpinionOnly(stage4InputSchema),
  STRUCTURE_APPROVAL_PLANNING: withRejectFinalOpinionOnly(stage5InputSchema),
  FINAL_OPERATIONAL_APPROVAL: withRejectFinalOpinionOnly(stage6InputSchema),
  DOCUMENT_COMPLETION: stage7InputSchema,
  TECHNICAL_LIAISON_REVIEW: withRejectFinalOpinionOnly(stage8InputSchema),
};

export type ActionablePhase1StageCode = keyof typeof STAGE_SCHEMA_BY_CODE;

export const STAGE_SLUG_BY_CODE: Record<ActionablePhase1StageCode, string> = {
  EVALUATION_PRIORITIZATION: 'evaluation-prioritization',
  OPERATIONAL_COMPLIANCE: 'operational-compliance',
  STRUCTURE_REVIEW: 'structure-review',
  STRUCTURE_APPROVAL_PLANNING: 'structure-approval-planning',
  FINAL_OPERATIONAL_APPROVAL: 'final-operational-approval',
  DOCUMENT_COMPLETION: 'document-completion',
  TECHNICAL_LIAISON_REVIEW: 'technical-liaison-review',
};

export interface StageFieldOption {
  value: string;
  labelKey: string;
  subtitleKey?: string | undefined;
  tone?: 'positive' | 'warning' | 'danger' | undefined;
}

export interface StageFieldDef {
  name: string | [string, string];
  labelKey: string;
  sectionKey: string;
  control:
    | 'select'
    | 'textarea'
    | 'text'
    | 'number'
    | 'files'
    | 'decision-cards'
    | 'allocations'
    | 'yes-no';
  required: boolean;
  layout?: 'cols-3' | 'cols-2' | undefined;
  options?: StageFieldOption[];
  min?: number;
  max?: number;
}

const ACTION_RESULT_OPTIONS: StageFieldOption[] = [
  {
    value: 'APPROVE_NEXT',
    labelKey: 'phase1.common.actionOptions.APPROVE_NEXT',
    tone: 'positive',
  },
  {
    value: 'RETURN_FOR_REVISION',
    labelKey: 'phase1.common.actionOptions.RETURN_FOR_REVISION',
    subtitleKey: 'phase1.common.actionSubtitles.RETURN_FOR_REVISION',
    tone: 'warning',
  },
  {
    value: 'REJECT',
    labelKey: 'phase1.common.actionOptions.REJECT',
    subtitleKey: 'phase1.common.actionSubtitles.REJECT',
    tone: 'danger',
  },
];

const STAGE2_IMPORTANCE_OPTIONS: StageFieldOption[] = [
  { value: 'DETERRENT', labelKey: 'phase1.step2.importance.DETERRENT' },
  { value: 'CRITICAL', labelKey: 'phase1.step2.importance.CRITICAL' },
  { value: 'VERY_IMPORTANT', labelKey: 'phase1.step2.importance.VERY_IMPORTANT' },
  { value: 'MODERATELY_IMPORTANT', labelKey: 'phase1.step2.importance.MODERATELY_IMPORTANT' },
  { value: 'LOW_IMPORTANCE', labelKey: 'phase1.step2.importance.LOW_IMPORTANCE' },
];

const STAGE2_PRIORITY_OPTIONS: StageFieldOption[] = [
  { value: 'P1', labelKey: 'phase1.step2.priority.P1' },
  { value: 'P2', labelKey: 'phase1.step2.priority.P2' },
  { value: 'P3', labelKey: 'phase1.step2.priority.P3' },
  { value: 'P4', labelKey: 'phase1.step2.priority.P4' },
];

const STAGE3_ALIGNMENT_OPTIONS: StageFieldOption[] = [
  { value: 'ALIGNED', labelKey: 'phase1.step3.generalStaffOptions.ALIGNED' },
  { value: 'NOT_ALIGNED', labelKey: 'phase1.step3.generalStaffOptions.NOT_ALIGNED' },
  { value: 'NEEDS_REVISION', labelKey: 'phase1.step3.generalStaffOptions.NEEDS_REVISION' },
];

const STAGE3_IMPORTANCE_OPTIONS: StageFieldOption[] = [
  { value: 'LOW_IMPORTANCE', labelKey: 'phase1.step3.importanceOptions.LOW_IMPORTANCE' },
  { value: 'IMPORTANT', labelKey: 'phase1.step3.importanceOptions.IMPORTANT' },
  { value: 'VERY_IMPORTANT', labelKey: 'phase1.step3.importanceOptions.VERY_IMPORTANT' },
  { value: 'CRITICAL', labelKey: 'phase1.step3.importanceOptions.CRITICAL' },
  { value: 'DETERRENT', labelKey: 'phase1.step3.importanceOptions.DETERRENT' },
];

const YES_NO_REVISION_OPTIONS: StageFieldOption[] = [
  { value: 'YES', labelKey: 'phase1.step5.coversOptions.YES' },
  { value: 'NO', labelKey: 'phase1.step5.coversOptions.NO' },
  { value: 'NEEDS_REVISION', labelKey: 'phase1.step5.coversOptions.NEEDS_REVISION' },
];

const APPROVAL_RESULT_OPTIONS: StageFieldOption[] = [
  { value: 'APPROVED', labelKey: 'phase1.step6.approvalOptions.APPROVED' },
  { value: 'NOT_APPROVED', labelKey: 'phase1.step6.approvalOptions.NOT_APPROVED' },
  { value: 'NEEDS_REVISION', labelKey: 'phase1.step6.approvalOptions.NEEDS_REVISION' },
];

const OPERATIONS_FINAL_DECISION_OPTIONS: StageFieldOption[] = [
  {
    value: 'APPROVE_TO_UNIT',
    labelKey: 'phase1.step6.finalDecisionOptions.APPROVE_TO_UNIT',
    subtitleKey: 'phase1.step6.finalDecisionSubtitles.APPROVE_TO_UNIT',
    tone: 'positive',
  },
  {
    value: 'RETURN_TO_PLANNING',
    labelKey: 'phase1.step6.finalDecisionOptions.RETURN_TO_PLANNING',
    subtitleKey: 'phase1.step6.finalDecisionSubtitles.RETURN_TO_PLANNING',
    tone: 'warning',
  },
  {
    value: 'RETURN_TO_COMPLIANCE',
    labelKey: 'phase1.step6.finalDecisionOptions.RETURN_TO_COMPLIANCE',
    subtitleKey: 'phase1.step6.finalDecisionSubtitles.RETURN_TO_COMPLIANCE',
    tone: 'warning',
  },
  {
    value: 'REJECT',
    labelKey: 'phase1.step6.finalDecisionOptions.REJECT',
    subtitleKey: 'phase1.step6.finalDecisionSubtitles.REJECT',
    tone: 'danger',
  },
];

const YES_NO_COMPLETION_OPTIONS: StageFieldOption[] = [
  { value: 'YES', labelKey: 'phase1.step8.clarityOptions.YES' },
  { value: 'NO', labelKey: 'phase1.step8.clarityOptions.NO' },
  { value: 'NEEDS_COMPLETION', labelKey: 'phase1.step8.clarityOptions.NEEDS_COMPLETION' },
];

/** finalOpinion then actionResult — matches docs/project-document.md field order */
const COMMON_FINAL_FIELDS: StageFieldDef[] = [
  {
    name: 'finalOpinion',
    labelKey: 'phase1.common.finalOpinion',
    sectionKey: 'phase1.common.sectionTitle',
    control: 'textarea',
    required: true,
  },
  {
    name: 'actionResult',
    labelKey: 'phase1.common.actionResult',
    sectionKey: 'phase1.common.sectionTitle',
    control: 'decision-cards',
    layout: 'cols-3',
    required: true,
    options: ACTION_RESULT_OPTIONS,
  },
];

export interface StageFormConfig {
  code: ActionablePhase1StageCode;
  submitButtonKey: string;
  hasCommonFinalSection: boolean;
  hasFileUpload: boolean;
  fields: StageFieldDef[];
}

export const STAGE_FORM_CONFIGS: Record<ActionablePhase1StageCode, StageFormConfig> = {
  EVALUATION_PRIORITIZATION: {
    code: 'EVALUATION_PRIORITIZATION',
    submitButtonKey: 'phase1.btnSubmitAndRefer',
    hasCommonFinalSection: true,
    hasFileUpload: false,
    fields: [
      {
        name: 'operationalNeedLevel',
        labelKey: 'phase1.step2.operationalNeedLevel',
        sectionKey: 'phase1.step2.sectionCriteria',
        control: 'select',
        required: true,
        options: STAGE2_IMPORTANCE_OPTIONS,
      },
      {
        name: 'missionImportanceLevel',
        labelKey: 'phase1.step2.missionImportanceLevel',
        sectionKey: 'phase1.step2.sectionCriteria',
        control: 'select',
        required: true,
        options: STAGE2_IMPORTANCE_OPTIONS,
      },
      {
        name: 'suggestedPriorityRank',
        labelKey: 'phase1.step2.suggestedPriorityRank',
        sectionKey: 'phase1.step2.sectionCriteria',
        control: 'select',
        required: false,
        options: STAGE2_PRIORITY_OPTIONS,
      },
      {
        name: 'evaluationJustification',
        labelKey: 'phase1.step2.evaluationJustification',
        sectionKey: 'phase1.step2.sectionCriteria',
        control: 'textarea',
        required: true,
      },
      {
        name: ['answers', 'evalQ1'],
        labelKey: 'phase1.step2.evalQ1',
        sectionKey: 'phase1.step2.sectionQuestions',
        control: 'textarea',
        required: true,
      },
      {
        name: ['answers', 'evalQ2'],
        labelKey: 'phase1.step2.evalQ2',
        sectionKey: 'phase1.step2.sectionQuestions',
        control: 'textarea',
        required: true,
      },
      {
        name: ['answers', 'evalQ3'],
        labelKey: 'phase1.step2.evalQ3',
        sectionKey: 'phase1.step2.sectionQuestions',
        control: 'textarea',
        required: true,
      },
      {
        name: ['answers', 'evalQ4'],
        labelKey: 'phase1.step2.evalQ4',
        sectionKey: 'phase1.step2.sectionQuestions',
        control: 'textarea',
        required: true,
      },
      ...COMMON_FINAL_FIELDS,
    ],
  },
  OPERATIONAL_COMPLIANCE: {
    code: 'OPERATIONAL_COMPLIANCE',
    submitButtonKey: 'phase1.btnSubmitAndRefer',
    hasCommonFinalSection: true,
    hasFileUpload: false,
    fields: [
      {
        name: ['answers', 'complianceQ1'],
        labelKey: 'phase1.step3.complianceQ1',
        sectionKey: 'phase1.step3.sectionTitle',
        control: 'textarea',
        required: true,
      },
      {
        name: 'requiredQuantity',
        labelKey: 'phase1.step3.requiredQuantity',
        sectionKey: 'phase1.step3.sectionTitle',
        control: 'number',
        required: true,
        min: 1,
      },
      {
        name: 'depotAllocations',
        labelKey: 'phase1.step3.depotAllocations',
        sectionKey: 'phase1.step3.sectionTitle',
        control: 'allocations',
        required: true,
      },
      {
        name: 'utilizationAllocations',
        labelKey: 'phase1.step3.utilizationAllocations',
        sectionKey: 'phase1.step3.sectionTitle',
        control: 'allocations',
        required: true,
      },
      {
        name: 'generalStaffAlignment',
        labelKey: 'phase1.step3.generalStaffAlignment',
        sectionKey: 'phase1.step3.sectionTitle',
        control: 'select',
        required: true,
        options: STAGE3_ALIGNMENT_OPTIONS,
      },
      {
        name: 'operationalImportance',
        labelKey: 'phase1.step3.operationalImportance',
        sectionKey: 'phase1.step3.sectionTitle',
        control: 'select',
        required: true,
        options: STAGE3_IMPORTANCE_OPTIONS,
      },
      {
        name: 'operationalImpactPercent',
        labelKey: 'phase1.step3.operationalImpactPercent',
        sectionKey: 'phase1.step3.sectionTitle',
        control: 'number',
        required: true,
        min: 0,
        max: 100,
      },
      ...COMMON_FINAL_FIELDS,
    ],
  },
  STRUCTURE_REVIEW: {
    code: 'STRUCTURE_REVIEW',
    submitButtonKey: 'phase1.btnSubmitAndRefer',
    hasCommonFinalSection: true,
    hasFileUpload: false,
    fields: [
      {
        name: 'requiresStructure',
        labelKey: 'phase1.step4.requiresStructure',
        sectionKey: 'phase1.step4.sectionTitle',
        control: 'yes-no',
        required: true,
      },
      {
        name: 'structureExistsInSystem',
        labelKey: 'phase1.step4.structureExistsInSystem',
        sectionKey: 'phase1.step4.sectionDetails',
        control: 'yes-no',
        required: true,
      },
      {
        name: 'designedStructureSummary',
        labelKey: 'phase1.step4.designedStructureSummary',
        sectionKey: 'phase1.step4.sectionDetails',
        control: 'textarea',
        required: true,
      },
      {
        name: 'structureApprovalRef',
        labelKey: 'phase1.step4.structureApprovalRef',
        sectionKey: 'phase1.step4.sectionDetails',
        control: 'text',
        required: true,
      },
      {
        name: 'proposedDeploymentLocation',
        labelKey: 'phase1.step4.proposedDeploymentLocation',
        sectionKey: 'phase1.step4.sectionDetails',
        control: 'text',
        required: true,
      },
      {
        name: 'proposedOrganization',
        labelKey: 'phase1.step4.proposedOrganization',
        sectionKey: 'phase1.step4.sectionDetails',
        control: 'textarea',
        required: true,
      },
      ...COMMON_FINAL_FIELDS,
    ],
  },
  STRUCTURE_APPROVAL_PLANNING: {
    code: 'STRUCTURE_APPROVAL_PLANNING',
    submitButtonKey: 'phase1.btnSubmitAndRefer',
    hasCommonFinalSection: true,
    hasFileUpload: false,
    fields: [
      {
        name: 'coversOperationalNeed',
        labelKey: 'phase1.step5.coversOperationalNeed',
        sectionKey: 'phase1.step5.sectionTitle',
        control: 'select',
        required: true,
        options: YES_NO_REVISION_OPTIONS,
      },
      {
        name: 'beneficiaryAndDeploymentConfirm',
        labelKey: 'phase1.step5.beneficiaryAndDeploymentConfirm',
        sectionKey: 'phase1.step5.sectionTitle',
        control: 'textarea',
        required: true,
      },
      {
        name: 'planningDeputyOpinion',
        labelKey: 'phase1.step5.planningDeputyOpinion',
        sectionKey: 'phase1.step5.sectionTitle',
        control: 'textarea',
        required: true,
      },
      ...COMMON_FINAL_FIELDS,
    ],
  },
  FINAL_OPERATIONAL_APPROVAL: {
    code: 'FINAL_OPERATIONAL_APPROVAL',
    submitButtonKey: 'phase1.btnFinalApprove',
    hasCommonFinalSection: true,
    hasFileUpload: false,
    fields: [
      {
        name: 'complianceApprovalResult',
        labelKey: 'phase1.step6.complianceApprovalResult',
        sectionKey: 'phase1.step6.sectionCompliance',
        control: 'select',
        required: true,
        options: APPROVAL_RESULT_OPTIONS,
      },
      {
        name: 'complianceApprovalOpinion',
        labelKey: 'phase1.step6.complianceApprovalOpinion',
        sectionKey: 'phase1.step6.sectionCompliance',
        control: 'textarea',
        required: true,
      },
      {
        name: 'structureApprovalResult',
        labelKey: 'phase1.step6.structureApprovalResult',
        sectionKey: 'phase1.step6.sectionStructure',
        control: 'select',
        required: true,
        options: APPROVAL_RESULT_OPTIONS,
      },
      {
        name: 'structureApprovalOpinion',
        labelKey: 'phase1.step6.structureApprovalOpinion',
        sectionKey: 'phase1.step6.sectionStructure',
        control: 'textarea',
        required: true,
      },
      {
        name: 'finalOpinion',
        labelKey: 'phase1.common.finalOpinion',
        sectionKey: 'phase1.step6.sectionStructure',
        control: 'textarea',
        required: true,
      },
      {
        name: 'operationsFinalDecision',
        labelKey: 'phase1.step6.operationsFinalDecision',
        sectionKey: 'phase1.step6.sectionStructure',
        control: 'decision-cards',
        layout: 'cols-2',
        required: true,
        options: OPERATIONS_FINAL_DECISION_OPTIONS,
      },
    ],
  },
  DOCUMENT_COMPLETION: {
    code: 'DOCUMENT_COMPLETION',
    submitButtonKey: 'phase1.btnSubmitDocs',
    hasCommonFinalSection: false,
    hasFileUpload: true,
    fields: [
      {
        name: ['answers', 'docsQ1'],
        labelKey: 'phase1.step7.docsQ1',
        sectionKey: 'phase1.step7.sectionQuestions',
        control: 'textarea',
        required: true,
      },
      {
        name: ['answers', 'docsQ2'],
        labelKey: 'phase1.step7.docsQ2',
        sectionKey: 'phase1.step7.sectionQuestions',
        control: 'textarea',
        required: true,
      },
      {
        name: ['answers', 'docsQ3'],
        labelKey: 'phase1.step7.docsQ3',
        sectionKey: 'phase1.step7.sectionQuestions',
        control: 'textarea',
        required: true,
      },
      {
        name: ['answers', 'docsQ4'],
        labelKey: 'phase1.step7.docsQ4',
        sectionKey: 'phase1.step7.sectionQuestions',
        control: 'textarea',
        required: true,
      },
      {
        name: 'supplementaryNotes',
        labelKey: 'phase1.step7.supplementaryNotes',
        sectionKey: 'phase1.step7.sectionTitle',
        control: 'textarea',
        required: false,
      },
      {
        name: 'attachments',
        labelKey: 'phase1.step7.attachments',
        sectionKey: 'phase1.step7.sectionTitle',
        control: 'files',
        required: false,
      },
    ],
  },
  TECHNICAL_LIAISON_REVIEW: {
    code: 'TECHNICAL_LIAISON_REVIEW',
    submitButtonKey: 'phase1.btnSubmitAndRefer',
    hasCommonFinalSection: true,
    hasFileUpload: false,
    fields: [
      {
        name: 'technicalAnnexAligned',
        labelKey: 'phase1.step8.technicalAnnexAligned',
        sectionKey: 'phase1.step8.sectionTitle',
        control: 'select',
        required: true,
        options: YES_NO_REVISION_OPTIONS,
      },
      {
        name: 'technicalNotesAndDiscrepancies',
        labelKey: 'phase1.step8.technicalNotesAndDiscrepancies',
        sectionKey: 'phase1.step8.sectionTitle',
        control: 'textarea',
        required: true,
      },
      {
        name: 'itemsAndQuantitiesClear',
        labelKey: 'phase1.step8.itemsAndQuantitiesClear',
        sectionKey: 'phase1.step8.sectionTitle',
        control: 'select',
        required: true,
        options: YES_NO_COMPLETION_OPTIONS,
      },
      {
        name: 'deliveryCriteriaClear',
        labelKey: 'phase1.step8.deliveryCriteriaClear',
        sectionKey: 'phase1.step8.sectionTitle',
        control: 'select',
        required: true,
        options: YES_NO_COMPLETION_OPTIONS,
      },
      {
        name: 'costEstimateBasisSufficient',
        labelKey: 'phase1.step8.costEstimateBasisSufficient',
        sectionKey: 'phase1.step8.sectionTitle',
        control: 'select',
        required: true,
        options: YES_NO_COMPLETION_OPTIONS,
      },
      ...COMMON_FINAL_FIELDS,
    ],
  },
};
