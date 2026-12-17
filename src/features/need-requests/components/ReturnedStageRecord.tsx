import { useTranslation } from 'react-i18next';
import { ExpandableText } from '@/shared/components/ExpandableText';
import type { StageSubmission } from '../schemas/needRequestSchemas';
import { getStageMeta, toFaDigits } from '../utils/needRequestFormatters';
import {
  getStagePayloadDisplayRows,
  getSubmissionFinalOpinion,
  SUBMISSION_DECISION_LABELS,
} from '../utils/stageSubmissionDisplay';

export interface ReturnedStageRecordProps {
  submission: StageSubmission;
  isFa: boolean;
}

export function ReturnedStageRecord({ submission, isFa }: ReturnedStageRecordProps) {
  const { t } = useTranslation('common');
  const meta = getStageMeta(submission.stage);
  const opinion = getSubmissionFinalOpinion(submission);
  const stageNum = isFa ? toFaDigits(meta.num) : String(meta.num);
  const rows = getStagePayloadDisplayRows(submission.stage, submission.payload, t).filter(
    (row) => row.key !== 'finalOpinion',
  );

  return (
    <div className="space-y-3">
      <div className="sokan-note sokan-note--warn">
        <div className="min-w-0 flex-1">
          <b className="block font-semibold">
            {stageNum}. {meta.title}
          </b>
          <span className="mt-0.5 block text-[12.5px] text-text-muted">
            {SUBMISSION_DECISION_LABELS[submission.decision]}
          </span>
          {opinion ? (
            <ExpandableText text={opinion} lines={3} className="mt-2 text-[13.5px] leading-[1.8]" />
          ) : null}
        </div>
      </div>
      {rows.length > 0 ? (
        <div className="rounded-[12px] border border-border-subtle px-4 py-1">
          {rows.map((row) => (
            <div key={row.key} className="sokan-kv items-start">
              <span className="shrink-0 text-text-muted">{row.label}</span>
              <b className="min-w-0 max-w-[65%] text-end font-medium text-text-primary">
                <ExpandableText text={row.value} lines={3} className="text-end" />
              </b>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
