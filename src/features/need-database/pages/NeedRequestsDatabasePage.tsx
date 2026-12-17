import {
  DatabaseOutlined,
  DollarOutlined,
  DownloadOutlined,
  EyeOutlined,
  SearchOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Spin, Tooltip } from 'antd';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import {
  buildCostEstimateView,
  formatScaledAmount,
  getStageMeta,
  isTerminalStage,
  needRequestsListQueryOptions,
  PURCHASE_TYPE_LABELS,
  rialToPersianWords,
  sumItemsCostUsd,
  toFaDigits,
  type NeedRequestDossier,
} from '@/features/need-requests';
import { formatCalendarDate, type AppLocale } from '@/shared/utils/date';

function getStatusPill(dossier: NeedRequestDossier, isFa: boolean): { cls: string; label: string } {
  if (dossier.status === 'DRAFT') {
    return { cls: 'sokan-pill--muted', label: isFa ? 'پیش‌نویس' : 'Draft' };
  }
  if (dossier.status === 'REJECTED') {
    return { cls: 'sokan-pill--bad', label: isFa ? 'عدم تأیید' : 'Rejected' };
  }
  if (dossier.status === 'RETURNED') {
    return { cls: 'sokan-pill--warn', label: isFa ? 'برگشتی' : 'Returned' };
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
    return { cls: 'sokan-pill--muted', label: isFa ? 'مختومه' : 'Archived' };
  }
  return { cls: 'sokan-pill--accent', label: isFa ? 'در جریان' : 'In Progress' };
}

export function NeedRequestsDatabasePage() {
  const { t, i18n } = useTranslation('common');
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [attentionOnly, setAttentionOnly] = useState(false);
  const listQuery = useQuery(needRequestsListQueryOptions);
  const isFa = i18n.language === 'fa';

  const allRows = useMemo(() => listQuery.data ?? [], [listQuery.data]);
  const totalCostRial = useMemo(
    () => allRows.reduce((sum, r) => sum + r.estimatedCostRial, 0),
    [allRows],
  );
  const totalCostUsd = useMemo(
    () => allRows.reduce((sum, r) => sum + sumItemsCostUsd(r.items), 0),
    [allRows],
  );
  const totalEstimate = buildCostEstimateView(totalCostRial, totalCostUsd);
  const attentionCount = useMemo(
    () => allRows.filter((r) => r.status === 'RETURNED' || r.reviewDeadline.isOverdue).length,
    [allRows],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allRows.filter((d) => {
      if (attentionOnly && d.status !== 'RETURNED' && !d.reviewDeadline.isOverdue) {
        return false;
      }
      if (!q) return true;
      return (
        d.trackingCode.toLowerCase().includes(q) ||
        d.title.toLowerCase().includes(q) ||
        d.applicantUnitId.toLowerCase().includes(q)
      );
    });
  }, [allRows, attentionOnly, search]);

  const fmtNum = (n: number | string) => (isFa ? toFaDigits(n) : String(n));

  const locale: AppLocale = isFa ? 'fa' : 'en';

  const handleExportCsv = () => {
    const header = [
      'TrackingCode',
      'Title',
      'Unit',
      'RegisteredAt',
      'StageEnteredAt',
      'PurchaseType',
      'Stage',
      'AmountRial',
      'AmountUsd',
    ];
    const lines = filtered.map((r) =>
      [
        r.trackingCode,
        `"${r.title.replace(/"/g, '""')}"`,
        `"${r.applicantUnitId.replace(/"/g, '""')}"`,
        formatCalendarDate(r.registeredAt, locale),
        formatCalendarDate(r.stageEnteredAt, locale),
        r.purchaseType,
        `"${getStageMeta(r.currentStage).title}"`,
        r.estimatedCostRial,
        sumItemsCostUsd(r.items),
      ].join(','),
    );
    const csv = `\uFEFF${[header.join(','), ...lines].join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sokan-need-requests.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const totalValueTooltip = (
    <div className="space-y-1 text-[12px]">
      {totalEstimate.thousandUsd !== null ? (
        <div className="tabular-nums">
          {formatScaledAmount(totalEstimate.thousandUsd, isFa)} {t('cost.thousandUsd')}
        </div>
      ) : null}
      {totalEstimate.fxRateRialPerUsd !== null ? (
        <div className="tabular-nums">
          {formatScaledAmount(totalEstimate.fxRateRialPerUsd, isFa)} {t('cost.fxRate')}
        </div>
      ) : null}
      <div>{rialToPersianWords(totalCostRial)}</div>
    </div>
  );

  return (
    <div className="space-y-4">
      <header className="sokan-band-head flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0 text-[20px] leading-[1.35] font-bold sm:text-[22px]">
          {t('needRequests.databaseTitle')}
        </h1>

        <button
          type="button"
          onClick={handleExportCsv}
          className="sokan-btn-band-ghost no-print inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-[10px] px-3.5 text-[13px] font-medium transition-colors"
        >
          <DownloadOutlined aria-hidden />
          <span>{t('database.exportExcel')}</span>
        </button>
      </header>

      <section className="sokan-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-4 py-3">
          <div className="relative min-w-[240px] max-w-[380px] flex-1">
            <SearchOutlined
              className="pointer-events-none absolute top-1/2 start-3.5 -translate-y-1/2 text-text-faint"
              aria-hidden
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('database.searchPlaceholder')}
              aria-label={t('database.searchPlaceholder')}
              className="h-[40px] w-full rounded-[10px] border border-border-base bg-bg-subtle ps-10 pe-3 text-[13.5px] text-text-primary outline-none transition-shadow placeholder:text-text-faint focus:border-accent focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--app-accent)_15%,transparent)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAttentionOnly(false)}
              aria-pressed={!attentionOnly}
              className={`inline-flex min-h-[36px] cursor-pointer items-center gap-2 rounded-[10px] border px-3 text-[12.5px] font-medium transition-colors ${
                !attentionOnly
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-border-base bg-bg-subtle text-text-secondary hover:border-border-strong'
              }`}
            >
              <DatabaseOutlined aria-hidden />
              <span>{t('database.kpiRegistered')}</span>
              <span className="font-bold tabular-nums">{fmtNum(allRows.length)}</span>
            </button>

            <button
              type="button"
              onClick={() => setAttentionOnly((prev) => !prev)}
              aria-pressed={attentionOnly}
              title={t('database.kpiAttentionSub')}
              className={`inline-flex min-h-[36px] cursor-pointer items-center gap-2 rounded-[10px] border px-3 text-[12.5px] font-medium transition-colors ${
                attentionOnly
                  ? 'border-danger bg-danger/10 text-danger'
                  : attentionCount > 0
                    ? 'border-border-base bg-bg-subtle text-danger hover:border-danger/50'
                    : 'border-border-base bg-bg-subtle text-text-secondary hover:border-border-strong'
              }`}
            >
              <WarningOutlined aria-hidden />
              <span>{t('database.kpiAttention')}</span>
              <span className="font-bold tabular-nums">{fmtNum(attentionCount)}</span>
            </button>

            <Tooltip title={totalValueTooltip}>
              <div className="inline-flex min-h-[36px] items-center gap-2 rounded-[10px] border border-border-base bg-bg-subtle px-3 text-[12.5px] text-text-secondary">
                <DollarOutlined className="text-text-muted" aria-hidden />
                <span>{t('database.kpiTotalValue')}:</span>
                <span className="font-bold tabular-nums text-text-primary">
                  {totalEstimate.millionRial !== null
                    ? `${formatScaledAmount(totalEstimate.millionRial, isFa)} ${t('cost.millionRial')}`
                    : '—'}
                </span>
              </div>
            </Tooltip>
          </div>
        </div>

        {listQuery.isPending ? (
          <div className="flex justify-center py-14">
            <Spin />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="sokan-table">
              <thead>
                <tr>
                  <th>{t('database.colCode')}</th>
                  <th>{t('database.colTitle')}</th>
                  <th>{t('database.colUnit')}</th>
                  <th>{t('database.colRegisteredAt')}</th>
                  <th>{t('database.colStageEnteredAt')}</th>
                  <th>{t('database.colPurchaseType')}</th>
                  <th>{t('database.colStage')}</th>
                  <th>{t('database.colAmount')}</th>
                  <th>{t('database.colAmountUsd')}</th>
                  <th>{t('database.colStatus')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.length > 0 ? (
                  filtered.map((row) => {
                    const pill = getStatusPill(row, isFa);
                    const costUsd = sumItemsCostUsd(row.items);
                    const rowEstimate = buildCostEstimateView(row.estimatedCostRial, costUsd);
                    return (
                      <tr key={row.id}>
                        <td>
                          <span className="sokan-code">{row.trackingCode}</span>
                        </td>
                        <td>
                          <b className="font-medium text-text-primary">{row.title}</b>
                        </td>
                        <td className="whitespace-nowrap">{row.applicantUnitId}</td>
                        <td
                          className="whitespace-nowrap tabular-nums text-text-secondary"
                          dir="ltr"
                        >
                          {formatCalendarDate(row.registeredAt, locale)}
                        </td>
                        <td
                          className="whitespace-nowrap tabular-nums text-text-secondary"
                          dir="ltr"
                        >
                          {formatCalendarDate(row.stageEnteredAt, locale)}
                        </td>
                        <td>
                          <span
                            className={`sokan-pill ${
                              row.purchaseType === 'FOREIGN'
                                ? 'sokan-pill--vio'
                                : 'sokan-pill--accent'
                            }`}
                          >
                            {PURCHASE_TYPE_LABELS[row.purchaseType]}
                          </span>
                        </td>
                        <td className="whitespace-nowrap text-text-secondary">
                          {getStageMeta(row.currentStage).short}
                        </td>
                        <td className="whitespace-nowrap font-semibold tabular-nums text-text-primary">
                          {rowEstimate.millionRial !== null ? (
                            <div>
                              <div>{formatScaledAmount(rowEstimate.millionRial, isFa)}</div>
                              {rowEstimate.fxRateRialPerUsd !== null ? (
                                <div className="text-[11px] font-normal text-text-muted">
                                  {formatScaledAmount(rowEstimate.fxRateRialPerUsd, isFa)}{' '}
                                  {t('cost.fxRate')}
                                </div>
                              ) : null}
                            </div>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="whitespace-nowrap font-semibold tabular-nums text-text-primary">
                          {rowEstimate.thousandUsd !== null
                            ? formatScaledAmount(rowEstimate.thousandUsd, isFa)
                            : '—'}
                        </td>
                        <td>
                          <span className={`sokan-pill ${pill.cls}`}>{pill.label}</span>
                        </td>
                        <td className="text-end">
                          <button
                            type="button"
                            onClick={() =>
                              void navigate(
                                row.status === 'DRAFT'
                                  ? `/need-requests/new?draft=${row.id}`
                                  : `/need-requests/${row.id}`,
                              )
                            }
                            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-[10px] border-0 bg-transparent px-3 text-[12.5px] font-medium text-accent transition-colors hover:bg-accent-soft"
                          >
                            <EyeOutlined aria-hidden />
                            <span>{t('database.details')}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={11} className="py-12 text-center text-text-muted">
                      {t('database.empty')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
