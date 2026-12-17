import { CheckCircleOutlined, DownloadOutlined, PrinterOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { SignatureStamp } from '@/features/auth';
import { ExpandableText } from '@/shared/components/ExpandableText';
import { formatCalendarDateTime, type AppLocale } from '@/shared/utils/date';
import type { NeedRequestDossier } from '../schemas/needRequestSchemas';
import { formatFileSize, formatRial, STAGE_MAP, toFaDigits } from '../utils/needRequestFormatters';
import { getStagePayloadDisplayRows } from '../utils/stageSubmissionDisplay';

interface Phase1CompletedViewProps {
  dossier: NeedRequestDossier;
  isFa: boolean;
  onPrint: () => void;
  onDownloadAttachment: (fileName: string, docType: string) => void;
}

export function Phase1CompletedView({
  dossier,
  isFa,
  onPrint,
  onDownloadAttachment,
}: Phase1CompletedViewProps) {
  const { t } = useTranslation('common');
  const locale: AppLocale = isFa ? 'fa' : 'en';
  const fmtNum = (n: number | string) => (isFa ? toFaDigits(n) : String(n));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-success/30 bg-success/10 p-4">
        <div className="flex items-center gap-3">
          <CheckCircleOutlined className="shrink-0 text-[24px] text-success" aria-hidden />
          <div>
            <b className="block text-[14.5px] font-bold text-text-primary">
              {t('phase1.step9.bannerTitle')}
            </b>
            <small className="mt-0.5 block text-[12.5px] text-text-secondary">
              {t('phase1.step9.bannerSub')}
            </small>
          </div>
        </div>
        <button
          type="button"
          onClick={onPrint}
          className="no-print inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-2 rounded-[10px] border border-border-base bg-bg-surface px-3.5 text-[13px] font-medium text-text-primary transition-colors hover:bg-chip"
        >
          <PrinterOutlined aria-hidden />
          <span>{t('needRequests.printA4')}</span>
        </button>
      </div>

      <section className="space-y-3">
        <h3 className="m-0 text-[14px] font-semibold text-text-primary">
          {t('phase1.step9.historyTitle')}
        </h3>
        <div className="space-y-3">
          {dossier.submissions.map((sub) => {
            const stageMeta = STAGE_MAP[sub.stage];
            const payloadRows =
              Object.keys(sub.payload).length > 0
                ? getStagePayloadDisplayRows(sub.stage, sub.payload, t)
                : [];
            const formattedDate = formatCalendarDateTime(sub.signedAt, locale) || sub.signedAt;

            return (
              <div
                key={sub.id}
                className="rounded-[14px] border border-border-base bg-bg-subtle/50 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <b className="block text-[13.5px] font-semibold text-text-primary">
                      {stageMeta ? `${fmtNum(stageMeta.num)}. ${stageMeta.title}` : sub.stage}
                    </b>
                    <div className="mt-0.5 text-[12.5px] text-text-secondary">
                      {sub.actor.fullName} · {sub.actor.roleLabel}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className="text-[12px] font-medium tabular-nums text-text-muted"
                      dir="ltr"
                    >
                      {isFa ? toFaDigits(formattedDate) : formattedDate}
                    </span>
                    <div className="rounded-[8px] border border-border-subtle bg-white px-2 py-1">
                      <SignatureStamp
                        fullName={sub.actor.fullName}
                        markClassName="h-[32px] w-[100px] object-contain"
                        nameClassName="mt-0.5 text-[9.5px] font-semibold text-slate-700"
                      />
                    </div>
                  </div>
                </div>

                {payloadRows.length > 0 ? (
                  <dl className="mt-3 mb-0 grid grid-cols-1 gap-2.5 border-t border-border-subtle pt-3 sm:grid-cols-2">
                    {payloadRows.map((row) => (
                      <div
                        key={row.key}
                        className="min-w-0 rounded-[10px] border border-border-subtle bg-bg-surface px-3 py-2"
                      >
                        <dt className="mb-0.5 text-[11.5px] font-normal text-text-muted">
                          {row.label}
                        </dt>
                        <dd className="m-0 text-[13px] font-medium text-text-primary">
                          <ExpandableText text={row.value} lines={3} className="block" />
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : null}

                {sub.questionAnswers && sub.questionAnswers.length > 0 ? (
                  <div className="mt-3 space-y-2 border-t border-border-subtle pt-3">
                    {sub.questionAnswers.map((qa) => (
                      <div
                        key={qa.questionCode}
                        className="min-w-0 rounded-[10px] border border-border-subtle bg-bg-surface px-3 py-2"
                      >
                        <div className="text-[11.5px] text-text-muted">
                          <ExpandableText text={qa.questionTextSnapshot} lines={2} />
                        </div>
                        <div className="mt-0.5 text-[13px] font-medium text-text-primary">
                          <ExpandableText text={qa.answerText || '—'} lines={3} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-3 border-t border-border-subtle pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="m-0 text-[14px] font-semibold text-text-primary">
            {t('phase1.step9.attachmentsTitle')}
          </h3>
          <span className="text-[12.5px] font-medium tabular-nums text-text-muted">
            {isFa
              ? formatRial(dossier.estimatedCostRial)
              : dossier.estimatedCostRial.toLocaleString('en-US')}{' '}
            ریال
          </span>
        </div>
        {dossier.attachments.length === 0 ? (
          <div className="rounded-[10px] border border-border-subtle bg-bg-subtle/50 px-3.5 py-3 text-[12.5px] text-text-muted">
            {t('phase1.step9.noAttachments')}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {dossier.attachments.map((att) => (
              <div key={att.fileId} className="sokan-file">
                <div className="min-w-0 flex-1">
                  <b className="block truncate text-[12.5px] font-medium text-text-primary">
                    {att.fileName}
                  </b>
                  <small className="block text-[11px] text-text-muted">
                    {formatFileSize(att.fileSizeBytes)} · v{fmtNum(att.version)}
                  </small>
                </div>
                <button
                  type="button"
                  onClick={() => onDownloadAttachment(att.fileName, att.documentType)}
                  aria-label={`${t('needRequests.downloadFile')} ${att.fileName}`}
                  className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-[10px] border border-border-base bg-bg-surface text-text-secondary transition-colors hover:bg-chip"
                >
                  <DownloadOutlined aria-hidden />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
