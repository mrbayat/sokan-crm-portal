import { MessageOutlined, SafetyOutlined, WalletOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { SignatureStamp } from '@/features/auth';
import type { NeedRequestDossier } from '../schemas/needRequestSchemas';
import {
  formatRial,
  formatUsdAmount,
  getStageMeta,
  rialToPersianWords,
  sumItemsCostUsd,
  toFaDigits,
} from '../utils/needRequestFormatters';
import { getSubmissionFinalOpinion } from '../utils/stageSubmissionDisplay';

export interface DeskInsightsRailProps {
  dossier: NeedRequestDossier;
  isFa: boolean;
}

const ANNUAL_CREDIT_MILLION_RIAL = 2_400_000;

export function DeskInsightsRail({ dossier, isFa }: DeskInsightsRailProps) {
  const { t } = useTranslation('common');
  const millionRial = Math.round(dossier.estimatedCostRial / 1_000_000);
  const costUsd = sumItemsCostUsd(dossier.items);
  const sharePct =
    ANNUAL_CREDIT_MILLION_RIAL > 0 ? (millionRial / ANNUAL_CREDIT_MILLION_RIAL) * 100 : 0;
  const approvedSignatures = dossier.submissions.filter(
    (s) => s.decision === 'APPROVE' || s.decision === 'SUBMIT',
  ).length;
  const opinionEntries = dossier.submissions
    .map((sub) => {
      const opinion = getSubmissionFinalOpinion(sub);
      if (!opinion) return null;
      return { sub, opinion, stageTitle: getStageMeta(sub.stage).short };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry != null);
  const lastSubmission = dossier.submissions[dossier.submissions.length - 1];

  const fmtNum = (n: number | string) => (isFa ? toFaDigits(n) : String(n));
  const fmtMoney = (n: number) => (isFa ? formatRial(n) : n.toLocaleString('en-US'));

  return (
    <aside className="grid gap-4 xl:sticky xl:top-[88px]">
      <section className="sokan-card">
        <div className="sokan-card-header">
          <h3 className="m-0 flex items-center gap-2 text-[15px] font-medium text-text-primary">
            <WalletOutlined aria-hidden />
            <span>{t('desk.financialTitle')}</span>
          </h3>
        </div>
        <div className="sokan-card-body">
          <div className="text-[32px] leading-[1.2] font-bold tabular-nums text-text-primary">
            {fmtMoney(millionRial)}
            <small className="ms-1.5 text-[13px] font-normal text-text-muted">
              {t('cartable.millionRialShort')}
            </small>
          </div>
          {costUsd > 0 ? (
            <div className="mt-1 text-[18px] font-semibold tabular-nums text-text-secondary">
              {formatUsdAmount(costUsd, isFa)}
              <small className="ms-1.5 text-[12px] font-normal text-text-muted">
                {t('cartable.usdShort')}
              </small>
            </div>
          ) : null}
          <p className="mt-1 mb-0 text-[12.5px] leading-[1.85] text-text-muted">
            {rialToPersianWords(dossier.estimatedCostRial)}
          </p>
          <div className="my-3.5 h-px bg-border-subtle" />
          <div className="sokan-kv">
            <span className="text-text-muted">{t('desk.annualCredit')}</span>
            <b className="tabular-nums text-text-primary">{fmtMoney(ANNUAL_CREDIT_MILLION_RIAL)}</b>
          </div>
          <div className="sokan-kv">
            <span className="text-text-muted">{t('desk.dossierShare')}</span>
            <b className="tabular-nums text-text-primary">{fmtNum(sharePct.toFixed(1))}٪</b>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-chip">
            <div
              className="h-full rounded-full bg-text-primary transition-all"
              style={{ width: `${Math.min(100, Math.max(3, sharePct * 6))}%` }}
            />
          </div>
        </div>
      </section>

      <section className="sokan-card">
        <div className="sokan-card-header">
          <h3 className="m-0 flex items-center gap-2 text-[15px] font-medium text-text-primary">
            <SafetyOutlined aria-hidden />
            <span>{t('desk.sodTitle')}</span>
          </h3>
        </div>
        <div className="sokan-card-body text-[13px]">
          <div className="sokan-kv">
            <span className="text-text-muted">{t('desk.sodRuleLabel')}</span>
            <span className="sokan-pill sokan-pill--ok">{t('desk.sodCompliant')}</span>
          </div>
          <div className="sokan-kv">
            <span className="text-text-muted">{t('desk.sodMultiSigLabel')}</span>
            <span className="sokan-pill sokan-pill--ok">
              {t('desk.sodMultiSigCount', { count: fmtNum(approvedSignatures) })}
            </span>
          </div>
          <div className="sokan-kv">
            <span className="text-text-muted">{t('desk.sodDuplicateLabel')}</span>
            <span className="sokan-pill sokan-pill--ok">{t('desk.sodNoDuplicate')}</span>
          </div>
          <div className="my-3 h-px bg-border-subtle" />
          <div className="mb-2 text-[12px] font-medium text-text-muted">
            {t('desk.sodOpinionsTitle')}
          </div>
          {opinionEntries.length > 0 ? (
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
              {opinionEntries.map(({ sub, opinion, stageTitle }) => (
                <li
                  key={sub.id}
                  className="rounded-[10px] border border-border-subtle bg-bg-subtle px-2.5 py-2"
                >
                  <div className="flex items-center justify-between gap-2 text-[11.5px] text-text-muted">
                    <span className="font-medium text-text-secondary">{stageTitle}</span>
                    <span>{sub.actor.fullName}</span>
                  </div>
                  <p className="mt-1 mb-0 text-[12.5px] leading-[1.7] text-text-primary">
                    {opinion}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <span className="text-[12.5px] text-text-muted">{t('desk.sodOpinionsEmpty')}</span>
          )}
        </div>
      </section>

      <section className="sokan-card">
        <div className="sokan-card-header">
          <h3 className="m-0 flex items-center gap-2 text-[15px] font-medium text-text-primary">
            <MessageOutlined aria-hidden />
            <span>{t('desk.lastEventTitle')}</span>
          </h3>
        </div>
        <div className="sokan-card-body">
          {lastSubmission ? (
            <div className="flex items-start gap-3">
              <div className="rounded-[8px] border border-border-subtle bg-white px-1.5 py-1">
                <SignatureStamp
                  fullName={lastSubmission.actor.fullName}
                  markClassName="h-10 w-[88px] object-contain"
                  nameClassName="mt-0.5 text-[9px] font-semibold text-slate-700"
                />
              </div>
              <div className="min-w-0 flex-1">
                <b className="block text-[13px] font-semibold text-text-primary">
                  {lastSubmission.actor.fullName}
                </b>
                <small className="mt-0.5 block text-[12px] text-text-muted">
                  {getSubmissionFinalOpinion(lastSubmission) ||
                    lastSubmission.returnSummary ||
                    lastSubmission.actor.roleLabel}
                </small>
                <small className="mt-1 block text-[11.5px] text-text-muted">
                  {lastSubmission.signedAt}
                </small>
              </div>
            </div>
          ) : (
            <span className="text-[13px] text-text-muted">{t('desk.noEvents')}</span>
          )}
        </div>
      </section>
    </aside>
  );
}
