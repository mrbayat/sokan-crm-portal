import { dayjs } from '@/shared/utils/date';
import type { DossierStatus, NeedUrgency, WorkflowStageCode } from '../schemas/needRequestSchemas';
import { toFaDigits } from './needRequestFormatters';

export const URGENCY_REVIEW_SLA_DAYS: Record<NeedUrgency, number> = {
  URGENT: 2,
  IMPORTANT: 3,
  NORMAL: 4,
};

export type ReviewDeadlineSnapshot = {
  daysRemaining: number;
  isOverdue: boolean;
  label: string;
};

function calendarDaysElapsed(stageEnteredAt: string, now: string | Date): number {
  const entered = dayjs(stageEnteredAt).startOf('day');
  const today = dayjs(now).startOf('day');
  if (!entered.isValid() || !today.isValid()) {
    return 0;
  }
  return Math.max(0, today.diff(entered, 'day'));
}

function formatDeadlineLabel(daysRemaining: number): string {
  if (daysRemaining < 0) {
    return `${toFaDigits(Math.abs(daysRemaining))} روز عبور از مهلت`;
  }
  if (daysRemaining === 0) {
    return 'مهلت امروز';
  }
  return `${toFaDigits(daysRemaining)} روز باقی‌مانده`;
}

export function computeReviewDeadline(input: {
  urgency: NeedUrgency;
  stageEnteredAt: string;
  now?: string | Date;
  status?: DossierStatus;
  currentStage?: WorkflowStageCode;
}): ReviewDeadlineSnapshot {
  const { urgency, stageEnteredAt, status, currentStage } = input;
  const now = input.now ?? new Date();

  if (status === 'REJECTED') {
    return {
      daysRemaining: 0,
      isOverdue: false,
      label: 'مختومه — عدم تأیید',
    };
  }

  if (
    status === 'COMPLETED' ||
    status === 'ARCHIVED' ||
    status === 'READY_FOR_CONTRACT' ||
    status === 'CLOSED_BY_STOCK' ||
    currentStage === 'PHASE1_COMPLETED'
  ) {
    return {
      daysRemaining: 0,
      isOverdue: false,
      label: 'تکمیل فرآیند فاز اول',
    };
  }

  const slaDays = URGENCY_REVIEW_SLA_DAYS[urgency];
  const elapsed = calendarDaysElapsed(stageEnteredAt, now);
  const daysRemaining = slaDays - elapsed;

  return {
    daysRemaining,
    isOverdue: daysRemaining < 0,
    label: formatDeadlineLabel(daysRemaining),
  };
}

export function withLiveReviewDeadline<
  T extends {
    urgency: NeedUrgency;
    stageEnteredAt: string;
    status: DossierStatus;
    currentStage: WorkflowStageCode;
    reviewDeadline: ReviewDeadlineSnapshot;
  },
>(dossier: T, now?: string | Date): T {
  return {
    ...dossier,
    reviewDeadline: computeReviewDeadline({
      urgency: dossier.urgency,
      stageEnteredAt: dossier.stageEnteredAt,
      status: dossier.status,
      currentStage: dossier.currentStage,
      ...(now !== undefined ? { now } : {}),
    }),
  };
}
