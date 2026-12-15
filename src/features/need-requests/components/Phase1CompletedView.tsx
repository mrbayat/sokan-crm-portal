import { CheckCircleOutlined, DownloadOutlined, PrinterOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import { useTranslation } from 'react-i18next';
import { SignatureStamp } from '@/features/auth';
import { ExpandableText } from '@/shared/components/ExpandableText';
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
  const fmtNum = (n: number | string) => (isFa ? toFaDigits(n) : String(n));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-success/30 bg-success/10 p-4">
        <div className="flex items-center gap-3">
          <CheckCircleOutlined className="text-[24px] text-success" aria-hidden />
          <div>
            <b className="block text-[15px] font-bold text-text-primary">
              {t('phase1.step9.bannerTitle')}
            </b>
            <small className="block text-[12px] text-text-secondary">
              {t('phase1.step9.bannerSub')}
            </small>
          </div>
        </div>
        <Button icon={<PrinterOutlined />} onClick={onPrint}>
          {t('needRequests.printA4')}
        </Button>
      </div>

      <section className="sokan-card p-4 sm:p-5">
        <h3 className="m-0 mb-3 text-[14.5px] font-semibold text-text-primary">
          {t('phase1.step9.historyTitle')}
        </h3>
        <div className="space-y-3">
          {dossier.submissions.map((sub) => {
            const stageMeta = STAGE_MAP[sub.stage];
            return (
              <div
                key={sub.id}
                className="rounded-[12px] border border-border-base bg-bg-subtle p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <b className="text-[13.5px] font-semibold text-text-primary">
                    {stageMeta ? `${fmtNum(stageMeta.num)}. ${stageMeta.title}` : sub.stage}
                  </b>
                  <span className="text-[11.5px] text-text-muted">{sub.signedAt}</span>
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-[12.5px] text-text-secondary">
                    {sub.actor.fullName} — {sub.actor.roleLabel}
                  </div>
                  <div className="rounded-[6px] border border-border-subtle bg-white px-1.5 py-1">
                    <SignatureStamp
                      fullName={sub.actor.fullName}
                      markClassName="h-[36px] w-[112px] object-contain"
                      nameClassName="mt-0.5 text-[9.5px] font-semibold text-slate-700"
                    />
                  </div>
                </div>

                {Object.keys(sub.payload).length > 0 ? (
                  <div className="mt-2 grid grid-cols-1 gap-1.5 border-t border-border-subtle pt-2 text-[12px] sm:grid-cols-2">
                    {getStagePayloadDisplayRows(sub.stage, sub.payload, t).map((row) => (
                      <div key={row.key} className="min-w-0">
                        <span className="text-text-muted">{row.label}: </span>
                        <ExpandableText
                          text={row.value}
                          lines={3}
                          className="inline-block max-w-full font-medium text-text-primary"
                        />
                      </div>
                    ))}
                  </div>
                ) : null}

                {sub.questionAnswers && sub.questionAnswers.length > 0 ? (
                  <div className="mt-2 space-y-1.5 border-t border-border-subtle pt-2 text-[12px]">
                    {sub.questionAnswers.map((qa) => (
                      <div key={qa.questionCode} className="min-w-0">
                        <ExpandableText
                          text={qa.questionTextSnapshot}
                          lines={2}
                          className="text-text-muted"
                        />
                        <ExpandableText
                          text={qa.answerText || '—'}
                          lines={3}
                          className="font-medium text-text-primary"
                        />
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <section className="sokan-card p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="m-0 text-[14.5px] font-semibold text-text-primary">
            {t('phase1.step9.attachmentsTitle')}
          </h3>
          <span className="text-[12px] text-text-muted tabular-nums">
            {isFa
              ? formatRial(dossier.estimatedCostRial)
              : dossier.estimatedCostRial.toLocaleString('en-US')}{' '}
            ریال
          </span>
        </div>
        {dossier.attachments.length === 0 ? (
          <div className="text-[12.5px] text-text-muted">{t('phase1.step9.noAttachments')}</div>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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
                <Button
                  type="text"
                  size="small"
                  icon={<DownloadOutlined />}
                  aria-label={`${t('needRequests.downloadFile')} ${att.fileName}`}
                  onClick={() => onDownloadAttachment(att.fileName, att.documentType)}
                />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
