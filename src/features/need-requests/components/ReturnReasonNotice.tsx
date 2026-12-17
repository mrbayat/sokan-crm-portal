import { Alert } from 'antd';
import { useTranslation } from 'react-i18next';
import { ExpandableText } from '@/shared/components/ExpandableText';
import type { NeedRequestDossier } from '../schemas/needRequestSchemas';
import { getStageMeta } from '../utils/needRequestFormatters';
import { getSubmissionFinalOpinion } from '../utils/stageSubmissionDisplay';

export interface ReturnReasonNoticeProps {
  dossier: NeedRequestDossier;
}

export function ReturnReasonNotice({ dossier }: ReturnReasonNoticeProps) {
  const { t } = useTranslation('common');

  if (dossier.status !== 'RETURNED') return null;

  const latestReturn =
    [...dossier.submissions].reverse().find((submission) => submission.decision === 'RETURN') ??
    null;
  if (!latestReturn) return null;

  const stageTitle = getStageMeta(latestReturn.stage).title;
  const opinion = getSubmissionFinalOpinion(latestReturn);

  return (
    <Alert
      type="warning"
      showIcon
      message={t('wizard.returnReasonTitle', { stage: stageTitle })}
      {...(opinion
        ? {
            description: (
              <ExpandableText text={opinion} lines={3} className="text-[13.5px] leading-[1.8]" />
            ),
          }
        : {})}
    />
  );
}
