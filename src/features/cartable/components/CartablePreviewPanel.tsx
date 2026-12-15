import { EditOutlined, EyeOutlined, PrinterOutlined, RollbackOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import {
  formatRial,
  formatUsdAmount,
  getStageMeta,
  isTerminalStage,
  sumItemsCostUsd,
  toFaDigits,
  type NeedRequestDossier,
} from '@/features/need-requests';
import { formatCalendarDate } from '@/shared/utils/date';
import { DossierVerticalTimeline } from './CartableVisuals';

export interface CartablePreviewPanelProps {
  dossier: NeedRequestDossier | null;
  canAct: boolean;
  isFa: boolean;
  onOpenDesk: (id: string) => void;
  onPrint: (dossier: NeedRequestDossier) => void;
}

function getStatusPill(dossier: NeedRequestDossier, isFa: boolean): { cls: string; label: string } {
  if (dossier.status === 'REJECTED') {
    return { cls: 'sokan-pill--bad', label: isFa ? 'عدم تأیید' : 'Rejected' };
  }
  if (dossier.status === 'RETURNED') {
    return { cls: 'sokan-pill--warn', label: isFa ? 'بازگشتی' : 'Returned' };
  }
  if (dossier.reviewDeadline.isOverdue) {
    return { cls: 'sokan-pill--bad', label: isFa ? 'تأخیردار' : 'Overdue' };
  }
  if (dossier.status === 'APPROVED') {
    return { cls: 'sokan-pill--ok', label: isFa ? 'تأییدشده' : 'Approved' };
  }
  if (
    dossier.status === 'COMPLETED' ||
    isTerminalStage(dossier.currentStage) ||
    dossier.status === 'READY_FOR_CONTRACT'
  ) {
    return { cls: 'sokan-pill--ok', label: isFa ? 'تکمیل‌شده' : 'Completed' };
  }
  if (dossier.status === 'ARCHIVED') {
    return { cls: 'sokan-pill--muted', label: isFa ? 'بایگانی' : 'Archived' };
  }
  return { cls: 'sokan-pill--accent', label: isFa ? 'در جریان' : 'In Progress' };
}

export function CartablePreviewPanel({
  dossier,
  canAct,
  isFa,
  onOpenDesk,
  onPrint,
}: CartablePreviewPanelProps) {
  const { t } = useTranslation('common');

  if (!dossier) {
    return (
      <div className="sokan-card sticky top-[88px] p-10 text-center text-[13.5px] text-text-muted">
        {t('cartable.noSelection')}
      </div>
    );
  }

  const stageMeta = getStageMeta(dossier.currentStage);
  const pill = getStatusPill(dossier, isFa);
  const millionRial = Math.round(dossier.estimatedCostRial / 1_000_000);
  const costUsd = sumItemsCostUsd(dossier.items);
  const stageNumDisplay = isFa
    ? toFaDigits(Math.min(stageMeta.num, 9))
    : Math.min(stageMeta.num, 9);
  const isDocumentCompletion = dossier.currentStage === 'DOCUMENT_COMPLETION';
  const actLabel =
    canAct && isDocumentCompletion
      ? t('needRequests.completeDocuments')
      : canAct
        ? t('needRequests.actOnDossier')
        : t('needRequests.viewDossier');
  const actButtonClass =
    canAct && isDocumentCompletion
      ? 'border-accent bg-accent text-white'
      : canAct
        ? 'border-brand bg-brand text-on-primary'
        : 'border-border-base bg-bg-surface text-text-primary hover:bg-chip';

  const latestReturn = [...dossier.submissions]
    .reverse()
    .find((s) => s.decision === 'RETURN' && s.returnSummary);

  return (
    <aside
      className="sokan-card overflow-hidden lg:sticky lg:top-[88px]"
      aria-label={t('cartable.previewAriaLabel')}
    >
      <div className="sokan-pv-head border-b border-border-subtle px-[22px] pt-5 pb-4">
        <div className="flex items-center justify-between gap-2">
          <span className="sokan-code">{dossier.trackingCode}</span>
          <span className={`sokan-pill ${pill.cls}`}>{pill.label}</span>
        </div>
        <h2 className="mt-2 mb-1 text-[18px] leading-[1.6] font-semibold text-text-primary">
          {dossier.title}
        </h2>
        <p className="m-0 text-[13px] leading-[1.7] text-text-muted">
          {dossier.initialDescription}
        </p>
      </div>

      <div className="sokan-facts">
        <div>
          <small className="block text-[12px] text-text-muted">
            {t('cartable.factCurrentStage')}
          </small>
          <b className="text-[13.5px] font-medium text-text-primary">
            {stageNumDisplay}. {stageMeta.title}
          </b>
        </div>
        <div>
          <small className="block text-[12px] text-text-muted">{t('cartable.factOwner')}</small>
          <b className="text-[13.5px] font-medium text-text-primary">{stageMeta.roleLabel}</b>
        </div>
        <div>
          <small className="block text-[12px] text-text-muted">{t('cartable.factEstimate')}</small>
          <b className="text-[13.5px] font-medium tabular-nums text-text-primary">
            {dossier.estimatedCostRial > 0 ? (
              <>
                {isFa ? formatRial(millionRial) : millionRial.toLocaleString('en-US')}{' '}
                <span className="text-[11.5px] font-normal text-text-muted">
                  {t('cartable.millionRialShort')}
                </span>
              </>
            ) : (
              t('cartable.unspecified')
            )}
          </b>
          {costUsd > 0 ? (
            <div className="mt-0.5 text-[12.5px] font-medium tabular-nums text-text-secondary">
              {formatUsdAmount(costUsd, isFa)}{' '}
              <span className="text-[11px] font-normal text-text-muted">
                {t('cartable.usdShort')}
              </span>
            </div>
          ) : null}
        </div>
        <div>
          <small className="block text-[12px] text-text-muted">{t('cartable.factDeadline')}</small>
          <b
            className={`text-[13.5px] font-medium ${
              dossier.reviewDeadline.isOverdue ? 'text-danger' : 'text-text-primary'
            }`}
          >
            {dossier.reviewDeadline.label}
          </b>
        </div>
        <div>
          <small className="block text-[12px] text-text-muted">
            {t('cartable.factRegisteredAt')}
          </small>
          <b className="text-[13.5px] font-medium tabular-nums text-text-primary" dir="ltr">
            {formatCalendarDate(dossier.registeredAt, isFa ? 'fa' : 'en')}
          </b>
        </div>
        <div>
          <small className="block text-[12px] text-text-muted">
            {t('cartable.factStageEnteredAt')}
          </small>
          <b className="text-[13.5px] font-medium tabular-nums text-text-primary" dir="ltr">
            {formatCalendarDate(dossier.stageEnteredAt, isFa ? 'fa' : 'en')}
          </b>
        </div>
      </div>

      {dossier.status === 'RETURNED' && latestReturn?.returnSummary ? (
        <div className="px-[22px] pt-3.5">
          <div className="sokan-note sokan-note--warn">
            <RollbackOutlined className="mt-1 shrink-0" aria-hidden />
            <div className="min-w-0">
              <div className="font-semibold">{t('cartable.returnedBannerTitle')}</div>
              <div className="text-[12.5px] opacity-90">{latestReturn.returnSummary}</div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="max-h-[380px] overflow-y-auto px-5 py-4">
        <DossierVerticalTimeline dossier={dossier} isFa={isFa} />
      </div>

      <div className="flex gap-2 px-5 pb-5">
        <button
          type="button"
          onClick={() => onOpenDesk(dossier.id)}
          className={`inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[12px] border px-4 text-[13.5px] font-medium transition-opacity hover:opacity-90 ${actButtonClass}`}
        >
          {canAct ? <EditOutlined aria-hidden /> : <EyeOutlined aria-hidden />}
          <span>{actLabel}</span>
        </button>

        <button
          type="button"
          onClick={() => onPrint(dossier)}
          aria-label={t('cartable.printOfficialForm')}
          className="inline-flex min-h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[12px] border border-border-base bg-bg-surface text-text-primary transition-colors hover:bg-chip"
        >
          <PrinterOutlined aria-hidden />
        </button>
      </div>
    </aside>
  );
}
