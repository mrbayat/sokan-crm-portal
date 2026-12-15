import type { TFunction } from 'i18next';
import type { StageSubmission, WorkflowStageCode } from '../schemas/needRequestSchemas';
import {
  STAGE_FORM_CONFIGS,
  type ActionablePhase1StageCode,
  type AllocationRow,
  type StageFieldDef,
} from '../schemas/stageWorkflowSchemas';

export const SUBMISSION_DECISION_LABELS: Record<StageSubmission['decision'], string> = {
  SUBMIT: 'ثبت و ارسال',
  APPROVE: 'تأیید',
  RETURN: 'عودت جهت اصلاح',
  REJECT: 'عدم تأیید',
};

export function getSubmissionFinalOpinion(sub: StageSubmission): string | undefined {
  const fromEval = sub.evaluationData?.finalOpinion?.trim();
  if (fromEval) return fromEval;

  const fromPayload =
    sub.payload.finalOpinion?.trim() ||
    sub.payload['نظریه نهایی']?.trim() ||
    sub.payload['نظریه نهایی / جمع‌بندی کارشناس']?.trim() ||
    sub.payload['نظریه نهایی / جمع‌بندی معاونت']?.trim();
  if (fromPayload) return fromPayload;

  const fromReturn = sub.returnSummary?.trim();
  return fromReturn || undefined;
}

const YES_NO_VALUE_LABELS: Record<string, string> = {
  YES: 'بله',
  NO: 'خیر',
};

function isActionableStage(code: WorkflowStageCode): code is ActionablePhase1StageCode {
  return code in STAGE_FORM_CONFIGS;
}

function fieldPayloadKey(name: StageFieldDef['name']): string | null {
  return typeof name === 'string' ? name : null;
}

function formatAllocationRows(rows: unknown): string {
  if (!Array.isArray(rows)) return '';
  return rows
    .map((row) => {
      if (!row || typeof row !== 'object') return '';
      const { quantity, location } = row as AllocationRow;
      const qty = Number(quantity) || 0;
      const loc = String(location ?? '').trim();
      if (!qty && !loc) return '';
      return `${qty}×${loc}`;
    })
    .filter(Boolean)
    .join('، ');
}

export function buildStagePayloadRecord(
  stageCode: ActionablePhase1StageCode,
  data: Record<string, unknown>,
): Record<string, string> {
  const config = STAGE_FORM_CONFIGS[stageCode];
  const payload: Record<string, string> = {};

  for (const field of config.fields) {
    const key = fieldPayloadKey(field.name);
    if (!key) continue;

    const val = data[key];
    if (val === undefined || val === null) continue;

    if (field.control === 'allocations') {
      const text = formatAllocationRows(val);
      if (text) payload[key] = text;
      continue;
    }

    if (typeof val === 'object') continue;

    const text = String(val).trim();
    if (text) payload[key] = text;
  }

  return payload;
}

export function getStagePayloadDisplayRows(
  stageCode: WorkflowStageCode,
  payload: Record<string, string>,
  t: TFunction,
): { key: string; label: string; value: string }[] {
  const config = isActionableStage(stageCode) ? STAGE_FORM_CONFIGS[stageCode] : null;
  const fieldByName = new Map<string, StageFieldDef>();
  if (config) {
    for (const field of config.fields) {
      const key = fieldPayloadKey(field.name);
      if (key) fieldByName.set(key, field);
    }
  }

  return Object.entries(payload).map(([key, rawValue]) => {
    const field = fieldByName.get(key);
    const label = field ? t(field.labelKey) : key;
    let value = rawValue;

    if (field?.options?.length) {
      const opt = field.options.find((o) => o.value === rawValue);
      if (opt) value = t(opt.labelKey);
    } else if (field?.control === 'yes-no' && YES_NO_VALUE_LABELS[rawValue]) {
      value = YES_NO_VALUE_LABELS[rawValue]!;
    } else if (!field && YES_NO_VALUE_LABELS[rawValue]) {
      value = YES_NO_VALUE_LABELS[rawValue]!;
    }

    return { key, label, value };
  });
}
