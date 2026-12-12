import type { QuestionAnswer, WorkflowStageCode } from '../schemas/needRequestSchemas';

export interface StageQuestionDefinition {
  questionCode: string;
  questionVersion: number;
  questionText: string;
  minLength: number;
  maxLength: number;
}

/**
 * Verbatim versioned stage questionnaires (docs/project-document.md v2.2.0, Sections 2-1 & 2-2).
 * Stored with `questionTextSnapshot` inside `stage_submissions` at signature time.
 */
const EVALUATION_PRIORITIZATION_QUESTIONS: readonly StageQuestionDefinition[] = [
  {
    questionCode: 'evalQ1',
    questionVersion: 1,
    questionText:
      'علت درخواست اضافه شدن، ارتقاء یا بهینه‌سازی این محصول به بدنه سازمان و مأموریت آن چیست؟',
    minLength: 1,
    maxLength: 4000,
  },
  {
    questionCode: 'evalQ2',
    questionVersion: 1,
    questionText: 'تعداد مورد نیاز و محل دقیق استفاده محصول چیست؟',
    minLength: 1,
    maxLength: 4000,
  },
  {
    questionCode: 'evalQ3',
    questionVersion: 1,
    questionText: 'انطباق محصول با الگوی مصوب یا مطالبات عملیاتی ستاد کل چگونه است؟',
    minLength: 1,
    maxLength: 4000,
  },
  {
    questionCode: 'evalQ4',
    questionVersion: 1,
    questionText: 'درجه اهمیت محصول در راستای توان عملیاتی و مقابله با تهدیدها چیست؟',
    minLength: 1,
    maxLength: 4000,
  },
] as const;

const OPERATIONAL_COMPLIANCE_QUESTIONS: readonly StageQuestionDefinition[] = [
  {
    questionCode: 'complianceQ1',
    questionVersion: 1,
    questionText:
      'علت درخواست اضافه شدن و یا ارتقاء و بهینه‌سازی این محصول به بدنه سازمان و مأموریت آن چیست؟',
    minLength: 1,
    maxLength: 4000,
  },
  {
    questionCode: 'complianceQ2',
    questionVersion: 1,
    questionText: 'تعداد مورد نیاز و محل دقیق استفاده محصول چیست؟',
    minLength: 1,
    maxLength: 4000,
  },
] as const;

export const StageQuestionsService = {
  getQuestionsForStage(stageCode: WorkflowStageCode): readonly StageQuestionDefinition[] {
    if (stageCode === 'EVALUATION_PRIORITIZATION') {
      return EVALUATION_PRIORITIZATION_QUESTIONS;
    }
    if (stageCode === 'OPERATIONAL_COMPLIANCE') {
      return OPERATIONAL_COMPLIANCE_QUESTIONS;
    }
    return [];
  },

  buildQuestionSnapshots(
    stageCode: WorkflowStageCode,
    answersByCode: Readonly<Record<string, string | undefined>>,
  ): QuestionAnswer[] {
    return this.getQuestionsForStage(stageCode).map((q) => ({
      questionCode: q.questionCode,
      questionVersion: q.questionVersion,
      questionTextSnapshot: q.questionText,
      answerText: (answersByCode[q.questionCode] ?? '').trim(),
    }));
  },
} as const;
