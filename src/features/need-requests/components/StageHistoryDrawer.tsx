import { Button, Descriptions, Drawer } from 'antd';
import { useTranslation } from 'react-i18next';
import { getSignatureForActor } from '@/features/auth';
import type { StageSubmission, WorkflowStageCode } from '../schemas/needRequestSchemas';
import { STAGE_MAP } from '../utils/needRequestFormatters';

interface StageHistoryDrawerProps {
  open: boolean;
  stageCode: WorkflowStageCode | null;
  submission: StageSubmission | null;
  onClose: () => void;
}

export function StageHistoryDrawer({
  open,
  stageCode,
  submission,
  onClose,
}: StageHistoryDrawerProps) {
  const { t, i18n } = useTranslation('common');
  const isRtl = i18n.language.startsWith('fa');
  const stageTitle = stageCode ? (STAGE_MAP[stageCode]?.title ?? stageCode) : '';

  return (
    <Drawer
      open={open}
      placement={isRtl ? 'right' : 'left'}
      size={560}
      destroyOnHidden
      title={`${t('needRequests.historyTitle')}: ${stageTitle}`}
      onClose={onClose}
      footer={
        <div className="flex justify-end">
          <Button type="primary" onClick={onClose}>
            {t('needRequests.close')}
          </Button>
        </div>
      }
    >
      {submission ? (
        <div className="space-y-4">
          <Descriptions bordered column={1} size="small">
            {Object.entries(submission.payload).map(([k, v]) => (
              <Descriptions.Item key={k} label={k}>
                {v}
              </Descriptions.Item>
            ))}
          </Descriptions>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-200 bg-gradient-to-br from-blue-50/70 to-bg-surface p-4 dark:border-blue-900 dark:from-blue-950/40">
            <div className="space-y-0.5">
              <div className="text-sm font-bold text-text-primary">{submission.actor.fullName}</div>
              <div className="text-xs text-text-secondary">{submission.actor.rankAndTitle}</div>
              <div className="text-[11px] text-text-secondary">{submission.signedAt}</div>
            </div>

            <div className="flex min-w-[138px] flex-col items-center rounded-lg border border-blue-200 bg-white px-2.5 py-1.5">
              <img
                src={getSignatureForActor(submission.actor)}
                alt={submission.actor.fullName}
                className="block h-[46px] w-[124px] object-contain"
              />
              <span className="mt-0.5 text-[9.5px] font-semibold text-slate-500">
                تصویر امضای صاحب سمت
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </Drawer>
  );
}
