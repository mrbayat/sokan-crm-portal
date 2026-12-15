import { CalendarOutlined, LockOutlined } from '@ant-design/icons';
import { Button, Drawer } from 'antd';
import { useTranslation } from 'react-i18next';
import { SignatureStamp } from '@/features/auth';
import { ExpandableText } from '@/shared/components/ExpandableText';
import { formatCalendarDate, type AppLocale } from '@/shared/utils/date';
import type { StageSubmission, WorkflowStageCode } from '../schemas/needRequestSchemas';
import { DOSSIER_STATUS_LABELS, STAGE_MAP, toFaDigits } from '../utils/needRequestFormatters';
import {
  getStagePayloadDisplayRows,
  SUBMISSION_DECISION_LABELS,
} from '../utils/stageSubmissionDisplay';

interface StageHistoryDrawerProps {
  open: boolean;
  stageCode: WorkflowStageCode | null;
  submission: StageSubmission | null;
  submissions?: StageSubmission[] | undefined;
  registeredAt?: string | undefined;
  stageEnteredAt?: string | undefined;
  onClose: () => void;
}

export function StageHistoryDrawer({
  open,
  stageCode,
  submission,
  submissions,
  registeredAt,
  stageEnteredAt,
  onClose,
}: StageHistoryDrawerProps) {
  const { t, i18n } = useTranslation('common');
  const isRtl = i18n.language.startsWith('fa');
  const locale: AppLocale = isRtl ? 'fa' : 'en';
  const stageMeta = stageCode ? STAGE_MAP[stageCode] : undefined;
  const stageTitle = stageMeta
    ? `${isRtl ? toFaDigits(stageMeta.num) : stageMeta.num}. ${stageMeta.title}`
    : (stageCode ?? '');
  const list = submissions && submissions.length > 0 ? submissions : submission ? [submission] : [];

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
      {list.length > 0 ? (
        <div className="space-y-5">
          {list.map((sub) => (
            <div
              key={sub.id}
              className="space-y-3 border-b border-border-subtle pb-4 last:border-b-0 last:pb-0"
            >
              <div className="sokan-card flex flex-wrap items-center gap-4 p-5">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-[15.5px] font-bold text-text-primary">
                    {sub.actor.fullName}
                  </div>
                  <div className="text-[12.5px] text-text-muted">{sub.actor.rankAndTitle}</div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="inline-flex items-center gap-1 rounded-[8px] bg-chip px-2 text-[11.5px] leading-[24px] text-text-secondary">
                      <CalendarOutlined aria-hidden />
                      {sub.signedAt}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col items-center rounded-[12px] border border-primary-border bg-white px-2.5 py-2">
                  <SignatureStamp
                    fullName={sub.actor.fullName}
                    markClassName="block h-[48px] w-[128px] object-contain"
                    nameClassName="mt-1 text-[10px] font-semibold text-slate-700"
                  />
                </div>
              </div>

              <div className="sokan-card px-5 py-2">
                <div className="sokan-kv">
                  <span className="text-text-muted">{t('overlays.historyAction')}</span>
                  <b className="text-text-primary">
                    {SUBMISSION_DECISION_LABELS[sub.decision] ?? sub.decision}
                  </b>
                </div>
                {getStagePayloadDisplayRows(sub.stage, sub.payload, t).map((row) => (
                  <div key={row.key} className="sokan-kv items-start">
                    <span className="shrink-0 text-text-muted">{row.label}</span>
                    <b className="min-w-0 max-w-[60%] text-end font-medium text-text-primary">
                      <ExpandableText text={row.value} lines={3} className="text-end" />
                    </b>
                  </div>
                ))}
                {registeredAt ? (
                  <div className="sokan-kv">
                    <span className="text-text-muted">{t('cartable.factRegisteredAt')}</span>
                    <b className="max-w-[60%] text-end font-medium text-text-primary" dir="ltr">
                      {formatCalendarDate(registeredAt, locale)}
                    </b>
                  </div>
                ) : null}
                {stageEnteredAt ? (
                  <div className="sokan-kv">
                    <span className="text-text-muted">{t('cartable.factStageEnteredAt')}</span>
                    <b className="max-w-[60%] text-end font-medium text-text-primary" dir="ltr">
                      {formatCalendarDate(stageEnteredAt, locale)}
                    </b>
                  </div>
                ) : null}
                <div className="sokan-kv">
                  <span className="text-text-muted">{t('overlays.historyStatus')}</span>
                  <span className="sokan-pill sokan-pill--ok">
                    {sub.decision === 'REJECT'
                      ? DOSSIER_STATUS_LABELS.REJECTED
                      : t('overlays.historyImmutable')}
                  </span>
                </div>
              </div>

              {sub.questionAnswers && sub.questionAnswers.length > 0 ? (
                <div className="sokan-card space-y-2.5 p-4">
                  <div className="text-[12.5px] font-semibold text-text-primary">
                    {t('phase1.step2.sectionQuestions')}
                  </div>
                  {sub.questionAnswers.map((qa) => (
                    <div
                      key={qa.questionCode}
                      className="rounded-[10px] border border-border-subtle bg-bg-subtle p-2.5"
                    >
                      <div className="text-[11.5px] text-text-muted">
                        <span className="me-1 font-mono">{qa.questionCode}</span>
                        {qa.questionTextSnapshot}
                      </div>
                      <ExpandableText
                        text={qa.answerText || '—'}
                        lines={3}
                        className="mt-1 text-[12.5px] font-medium text-text-primary"
                      />
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ))}

          <div className="sokan-note sokan-note--info text-[12.5px]">
            <LockOutlined className="mt-0.5 shrink-0" aria-hidden />
            <span>{t('desk.appendOnlyNote')}</span>
          </div>
        </div>
      ) : null}
    </Drawer>
  );
}
