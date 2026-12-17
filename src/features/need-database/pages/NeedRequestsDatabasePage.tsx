import {
  DatabaseOutlined,
  DollarOutlined,
  DownloadOutlined,
  EyeOutlined,
  HomeOutlined,
  SearchOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Spin } from 'antd';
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
    if (!q) return allRows;
    return allRows.filter(
      (d) =>
        d.trackingCode.toLowerCase().includes(q) ||
        d.title.toLowerCase().includes(q) ||
        d.applicantUnitId.toLowerCase().includes(q),
    );
  }, [allRows, search]);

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

  return (
    <div className="space-y-5">
      <header className="sokan-band-head flex min-h-[96px] flex-wrap items-end justify-between gap-4 pb-2">
        <div>
          <div className="sokan-band-crumbs mb-1 flex items-center gap-1.5 text-[12.5px]">
            <HomeOutlined className="text-[13px]" aria-hidden />
            <span>{t('app.name')}</span>
            <span>/</span>
            <span>{t('nav.databaseShort')}</span>
          </div>
          <h1 className="m-0 text-[28px] leading-[1.35] font-bold sm:text-[34px]">
            {t('needRequests.databaseTitle')}
          </h1>
          <p className="m-0 mt-0.5 text-[14px]">{t('needRequests.databaseSubtitle')}</p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="sokan-btn-band-ghost no-print inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[12px] px-4 text-[13.5px] font-medium transition-colors"
        >
          <DownloadOutlined aria-hidden />
          <span>{t('database.exportExcel')}</span>
        </button>
      </header>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="sokan-tile sokan-tile--hero">
          <div className="sokan-tile-lbl flex items-center gap-2 text-[13px]">
            <DatabaseOutlined aria-hidden />
            <span>{t('database.kpiRegistered')}</span>
          </div>
          <div className="mt-2 text-[44px] leading-[1.1] font-bold tabular-nums">
            {fmtNum(allRows.length)}
          </div>
        </div>

        <div className="sokan-tile">
          <div className="flex items-center gap-2 text-[13px] text-text-muted">
            <DollarOutlined aria-hidden />
            <span>{t('database.kpiTotalValue')}</span>
          </div>
          <div className="mt-2 text-[32px] leading-[1.2] font-bold tabular-nums text-text-primary">
            {totalEstimate.millionRial !== null
              ? formatScaledAmount(totalEstimate.millionRial, isFa)
              : '—'}{' '}
            <small className="text-[13px] font-normal text-text-muted">
              {t('cost.millionRial')}
            </small>
          </div>
          {totalEstimate.thousandUsd !== null ? (
            <div className="mt-1 text-[14px] font-semibold tabular-nums text-text-secondary">
              {formatScaledAmount(totalEstimate.thousandUsd, isFa)}{' '}
              <small className="text-[12px] font-normal text-text-muted">
                {t('cost.thousandUsd')}
              </small>
            </div>
          ) : null}
          {totalEstimate.fxRateRialPerUsd !== null ? (
            <div className="mt-1 text-[12.5px] font-medium tabular-nums text-text-secondary">
              {formatScaledAmount(totalEstimate.fxRateRialPerUsd, isFa)} {t('cost.fxRate')}
            </div>
          ) : null}
          <div className="mt-1 line-clamp-1 text-[12px] text-text-muted">
            {rialToPersianWords(totalCostRial)}
          </div>
        </div>

        <div className="sokan-tile">
          <div className="flex items-center gap-2 text-[13px] text-danger">
            <WarningOutlined aria-hidden />
            <span>{t('database.kpiAttention')}</span>
          </div>
          <div className="mt-2 text-[32px] leading-[1.1] font-bold tabular-nums text-danger sm:text-[44px]">
            {fmtNum(attentionCount)}
          </div>
          <div className="mt-1 text-[12.5px] text-text-muted">{t('database.kpiAttentionSub')}</div>
        </div>
      </section>

      <section className="sokan-card overflow-hidden">
        <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-3.5">
          <div className="relative max-w-[420px] flex-1">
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
              className="h-[44px] w-full rounded-[12px] border border-border-base bg-bg-subtle ps-10 pe-3 text-[13.5px] text-text-primary outline-none transition-shadow placeholder:text-text-faint focus:border-accent focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--app-accent)_15%,transparent)]"
            />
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
