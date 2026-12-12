import { CalendarOutlined, LockOutlined } from '@ant-design/icons';
import { Button, Drawer } from 'antd';
import { useTranslation } from 'react-i18next';
import { getSignatureForActor } from '@/features/auth';
import type { StageSubmission, WorkflowStageCode } from '../schemas/needRequestSchemas';
import { STAGE_MAP, toFaDigits } from '../utils/needRequestFormatters';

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
  const stageMeta = stageCode ? STAGE_MAP[stageCode] : undefined;
  const stageTitle = stageMeta
    ? `${isRtl ? toFaDigits(stageMeta.num) : stageMeta.num}. ${stageMeta.title}`
    : (stageCode ?? '');

  return (
    <Drawer
      open={open}
      placement={isRtl ? 'right' : 'left'}
      size={540}
      destroyOnHidden
      title={
        <div>
          <small className="block text-[11.5px] font-normal text-text-muted">
            {t('needRequests.historyTitle')}
          </small>
          <span className="text-[17px] font-semibold text-text-primary">{stageTitle}</span>
        </div>
      }
      onClose={onClose}
      footer={
        <div className="flex justify-end">
          <Button type="primary" onClick={onClose} className="min-h-[40px] rounded-[12px]">
            {t('needRequests.close')}
          </Button>
        </div>
      }
    >
      {submission ? (
        <div className="space-y-4">
          <div className="sokan-card flex flex-wrap items-center gap-4 p-5">
            <div className="sokan-seal whitespace-pre-line">
              {submission.decision === 'RETURN'
                ? 'بازگشت\nبرای\nاصلاح'
                : 'تأیید شد\nامضای\nدیجیتال'}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-[15.5px] font-bold text-text-primary">
                {submission.actor.fullName}
              </div>
              <div className="text-[12.5px] text-text-muted">{submission.actor.rankAndTitle}</div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1 rounded-[8px] bg-chip px-2 text-[11.5px] leading-[24px] text-text-secondary">
                  <CalendarOutlined aria-hidden />
                  {submission.signedAt}
                </span>
                <span className="sokan-code text-[11.5px]">{submission.signatureReceiptId}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center rounded-[14px] border border-primary-border bg-white p-3">
            <div className="flex flex-col items-center">
              <img
                src={getSignatureForActor(submission.actor)}
                alt={submission.actor.fullName}
                className="block h-[50px] w-[140px] object-contain"
              />
              <span className="mt-1 text-[10px] font-semibold text-slate-500">
                تصویر امضای صاحب سمت
              </span>
            </div>
          </div>

          <div className="sokan-card px-5 py-2">
            <div className="sokan-kv">
              <span className="text-text-muted">{t('overlays.historyAction')}</span>
              <b className="text-text-primary">{submission.decision}</b>
            </div>
            <div className="sokan-kv">
              <span className="text-text-muted">{t('overlays.historyVersion')}</span>
              <b className="text-text-primary">
                v{isRtl ? toFaDigits(submission.revision) : submission.revision}
              </b>
            </div>
            {Object.entries(submission.payload).map(([k, v]) => (
              <div key={k} className="sokan-kv">
                <span className="text-text-muted">{k}</span>
                <b className="max-w-[60%] text-end font-medium text-text-primary">{v}</b>
              </div>
            ))}
            <div className="sokan-kv">
              <span className="text-text-muted">{t('overlays.historyStatus')}</span>
              <span className="sokan-pill sokan-pill--ok">{t('overlays.historyImmutable')}</span>
            </div>
          </div>

          <div className="sokan-note sokan-note--info text-[12.5px]">
            <LockOutlined className="mt-0.5 shrink-0" aria-hidden />
            <span>{t('desk.appendOnlyNote')}</span>
          </div>
        </div>
      ) : null}
    </Drawer>
  );
}
