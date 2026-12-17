import {
  AppstoreOutlined,
  ArrowRightOutlined,
  BankOutlined,
  BarChartOutlined,
  ClockCircleOutlined,
  EditOutlined,
  ExperimentOutlined,
  HomeOutlined,
  InboxOutlined,
  PlusOutlined,
  PrinterOutlined,
  ProductOutlined,
  RollbackOutlined,
  SearchOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import { Spin } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { sessionQueryOptions } from '@/features/auth';
import {
  buildCostEstimateView,
  canUserActOnDossier,
  CostEstimateFigures,
  formatScaledAmount,
  getCartableActionLabelKey,
  getStageMeta,
  hasReachedUserCartable,
  isDossierInUserApprovedTab,
  isDossierInUserReturnedTab,
  isDossierRelatedToUser,
  isTerminalStage,
  needRequestsListQueryOptions,
  PrintPreviewModal,
  rialToPersianWords,
  sumItemsCostUsd,
  TODAY_JALALI,
  toFaDigits,
  URGENCY_LABELS,
  type NeedRequestDossier,
} from '@/features/need-requests';
import { formatCalendarDate, type AppLocale } from '@/shared/utils/date';
import { CartablePreviewPanel } from '../components/CartablePreviewPanel';
import { isRejectionAlarmSeen, useRejectionAlarmStore } from '../state/rejectionAlarmStore';
import {
  ProgressRing,
  Sparkline,
  StageFlowChart,
  StageProgressSegments,
} from '../components/CartableVisuals';

type CartableFilter = 'awaitingMe' | 'related' | 'approved' | 'returned' | 'completed' | 'all';

const JALALI_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const;

function getBarToneClass(dossier: NeedRequestDossier): string {
  if (dossier.status === 'REJECTED' || dossier.reviewDeadline.isOverdue) return 'bg-danger';
  if (dossier.status === 'RETURNED') return 'bg-warning';
  if (isTerminalStage(dossier.currentStage) || dossier.status === 'READY_FOR_CONTRACT') {
    return 'bg-success';
  }
  return 'bg-accent';
}

function getListStatusPill(
  dossier: NeedRequestDossier,
  isFa: boolean,
): { cls: string; label: string } {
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
    return { cls: 'sokan-pill--muted', label: isFa ? 'بایگانی' : 'Archived' };
  }
  return { cls: 'sokan-pill--accent', label: isFa ? 'در جریان' : 'In Progress' };
}

function getUrgencyClass(urgency: NeedRequestDossier['urgency']): string {
  if (urgency === 'URGENT') return 'sokan-pill--bad';
  if (urgency === 'IMPORTANT') return 'sokan-pill--warn';
  return 'sokan-pill--muted';
}

function RejectionCountBadge({ count }: { count: string }) {
  return (
    <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-danger px-1.5 text-[11px] leading-none font-semibold text-white tabular-nums">
      {count}
    </span>
  );
}

export function CartablePage() {
  const { t, i18n } = useTranslation('common');
  const navigate = useNavigate();
  const [filter, setFilter] = useState<CartableFilter>('awaitingMe');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [printDossier, setPrintDossier] = useState<NeedRequestDossier | null>(null);

  const isFa = i18n.language === 'fa';
  const locale: AppLocale = isFa ? 'fa' : 'en';
  const sessionQuery = useQuery(sessionQueryOptions);
  const listQuery = useQuery(needRequestsListQueryOptions);
  const user = sessionQuery.data ?? null;
  const dossiers = useMemo(() => listQuery.data ?? [], [listQuery.data]);

  const activeDossiers = useMemo(() => dossiers.filter((d) => d.status !== 'ARCHIVED'), [dossiers]);
  const cartableScope = useMemo(
    () => activeDossiers.filter((d) => hasReachedUserCartable(d, user)),
    [activeDossiers, user],
  );
  const relatedList = useMemo(
    () => activeDossiers.filter((d) => isDossierRelatedToUser(d, user)),
    [activeDossiers, user],
  );
  const mineList = useMemo(
    () => activeDossiers.filter((d) => canUserActOnDossier(d, user).allowed),
    [activeDossiers, user],
  );
  const approvedList = useMemo(
    () => cartableScope.filter((d) => isDossierInUserApprovedTab(d, user)),
    [cartableScope, user],
  );
  const returnedList = useMemo(
    () => cartableScope.filter((d) => isDossierInUserReturnedTab(d, user)),
    [cartableScope, user],
  );
  const completedList = useMemo(
    () => relatedList.filter((d) => d.status === 'COMPLETED' || isTerminalStage(d.currentStage)),
    [relatedList],
  );
  const lateList = useMemo(
    () => relatedList.filter((d) => d.reviewDeadline.isOverdue),
    [relatedList],
  );

  const totalCostRial = useMemo(
    () => relatedList.reduce((sum, d) => sum + d.estimatedCostRial, 0),
    [relatedList],
  );
  const totalCostUsd = useMemo(
    () => relatedList.reduce((sum, dossier) => sum + sumItemsCostUsd(dossier.items), 0),
    [relatedList],
  );
  const totalEstimate = buildCostEstimateView(totalCostRial, totalCostUsd);
  const activeStageCount = useMemo(
    () => new Set(relatedList.map((d) => d.currentStage)).size,
    [relatedList],
  );

  const isApplicant = user?.roleCode === 'ROLE_APPLICANT_UNIT';
  const seenRejectionKeys = useRejectionAlarmStore((state) => state.seenKeys);
  const acknowledgeRejection = useRejectionAlarmStore((state) => state.acknowledge);
  const rejectedRelatedCount = useMemo(() => {
    if (!isApplicant || !user) return 0;
    return relatedList.filter(
      (dossier) =>
        dossier.status === 'REJECTED' &&
        !isRejectionAlarmSeen(seenRejectionKeys, user.userId, dossier.id),
    ).length;
  }, [isApplicant, relatedList, seenRejectionKeys, user]);

  const filteredList = useMemo(() => {
    const base =
      filter === 'all'
        ? cartableScope
        : filter === 'related'
          ? relatedList
          : filter === 'awaitingMe'
            ? mineList
            : filter === 'approved'
              ? approvedList
              : filter === 'returned'
                ? returnedList
                : completedList;

    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.trackingCode.toLowerCase().includes(q) ||
        d.applicantUnitId.toLowerCase().includes(q),
    );
  }, [
    approvedList,
    cartableScope,
    completedList,
    filter,
    mineList,
    relatedList,
    returnedList,
    searchQuery,
  ]);

  const selectedDossier = useMemo(() => {
    if (selectedId) {
      const found = filteredList.find((d) => d.id === selectedId);
      if (found) return found;
    }
    return filteredList[0] ?? null;
  }, [filteredList, selectedId]);

  const userLastName = user?.fullName ? (user.fullName.trim().split(/\s+/).slice(-1)[0] ?? '') : '';
  const todayJalaliText = isFa
    ? `${toFaDigits(TODAY_JALALI.d)} ${JALALI_MONTHS[TODAY_JALALI.m - 1] ?? ''} ${toFaDigits(TODAY_JALALI.y)}`
    : `${TODAY_JALALI.y}/${String(TODAY_JALALI.m).padStart(2, '0')}/${String(TODAY_JALALI.d).padStart(2, '0')}`;

  const fmtNum = (n: number) => (isFa ? toFaDigits(n) : String(n));
  const rejectedCountText = rejectedRelatedCount > 0 ? fmtNum(rejectedRelatedCount) : null;

  const filterOptions: { key: CartableFilter; label: string }[] = useMemo(() => {
    if (isApplicant) {
      return [
        { key: 'awaitingMe', label: t('phase1.tabs.awaitingMe') },
        { key: 'related', label: t('phase1.tabs.related') },
        { key: 'approved', label: t('phase1.tabs.approved') },
        { key: 'returned', label: t('phase1.tabs.returned') },
        { key: 'completed', label: t('phase1.tabs.completed') },
      ];
    }
    return [
      { key: 'awaitingMe', label: t('phase1.tabs.awaitingMe') },
      { key: 'approved', label: t('phase1.tabs.approved') },
      { key: 'returned', label: t('phase1.tabs.returned') },
      { key: 'all', label: t('phase1.tabs.all') },
    ];
  }, [isApplicant, t]);

  const selectDossier = (dossier: NeedRequestDossier) => {
    if (isApplicant && user && dossier.status === 'REJECTED') {
      acknowledgeRejection(user.userId, dossier.id);
    }
    setSelectedId(dossier.id);
  };

  const handleOpenDesk = (id: string) => {
    const dossier = dossiers.find((item) => item.id === id);
    if (dossier) selectDossier(dossier);
    if (dossier?.status === 'DRAFT') {
      void navigate(`/need-requests/new?draft=${id}`);
      return;
    }
    void navigate(`/need-requests/${id}`);
  };

  return (
    <div className="space-y-5">
      {/* Page Head */}
      <header className="sokan-band-head flex min-h-[96px] flex-wrap items-end justify-between gap-4 pb-2">
        <div>
          <div className="sokan-band-crumbs mb-1 flex items-center gap-1.5 text-[12.5px]">
            <HomeOutlined className="text-[13px]" aria-hidden />
            <span>{t('app.name')}</span>
            <span>/</span>
            <span>{t('nav.cartableShort')}</span>
          </div>
          <h1 className="m-0 text-[30px] leading-[1.35] font-bold sm:text-[34px]">
            {userLastName
              ? t('cartable.greeting', { name: userLastName })
              : t('needRequests.cartableTitle')}
          </h1>
          <p className="m-0 mt-0.5 text-[14px]">
            {t('cartable.todayPrefix', { date: todayJalaliText })} ·{' '}
            {mineList.length > 0
              ? t('cartable.pendingSummary', { count: fmtNum(mineList.length) })
              : t('cartable.emptyMineSummary')}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2.5">
          {user?.roleCode === 'ROLE_APPLICANT_UNIT' ? (
            <button
              type="button"
              onClick={() => void navigate('/need-requests/new')}
              className="sokan-btn-gold inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-[14px] px-5 text-[14.5px] font-semibold transition-all"
            >
              <PlusOutlined aria-hidden />
              <span>{t('needRequests.newRequestBtn')}</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => window.print()}
            className="sokan-btn-band-ghost inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-[14px] px-5 text-[14.5px] font-medium transition-colors"
          >
            <PrinterOutlined aria-hidden />
            <span>{t('cartable.printList')}</span>
          </button>
        </div>
      </header>

      {/* Bento Summary Grid */}
      <section
        className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-12"
        aria-label={t('cartable.summaryAriaLabel')}
      >
        <button
          type="button"
          onClick={() => setFilter('awaitingMe')}
          aria-pressed={filter === 'awaitingMe'}
          className="sokan-tile sokan-tile--hero flex flex-col justify-between md:col-span-2 lg:col-span-4 lg:row-span-2"
        >
          <div className="sokan-tile-lbl flex items-center gap-2 text-[13px]">
            <InboxOutlined aria-hidden />
            <span>{t('needRequests.kpiMyAction')}</span>
          </div>

          <div className="relative my-1.5 flex items-center justify-center">
            <ProgressRing
              ratio={cartableScope.length > 0 ? mineList.length / cartableScope.length : 0}
              size={108}
              strokeWidth={10}
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-[36px] leading-none font-bold tabular-nums">
                {fmtNum(mineList.length)}
              </div>
              <small className="sokan-tile-ft mt-0.5 text-[11px]">
                {t('cartable.ofTotal', { total: fmtNum(cartableScope.length) })}
              </small>
            </div>
          </div>

          <div>
            {mineList.length === 0 ? (
              <div className="sokan-tile-ft text-[12px]">{t('cartable.emptyMineSummary')}</div>
            ) : null}
            <div className="mt-2.5 inline-flex items-center gap-1.5 text-[13px] font-medium text-gold-2">
              <span>{t('cartable.viewList')}</span>
              <ArrowRightOutlined className="text-[12px] rtl-mirror" aria-hidden />
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilter('related')}
          aria-pressed={filter === 'related'}
          aria-label={
            rejectedCountText
              ? t('cartable.rejectedRelatedTileAria', { count: rejectedCountText })
              : undefined
          }
          className={`sokan-tile lg:col-span-3${rejectedCountText ? ' shadow-[inset_0_0_0_2px_var(--app-danger)]' : ''}`}
        >
          <div
            className={`flex items-center gap-2 text-[13px] ${rejectedCountText ? 'text-danger' : 'text-text-muted'}`}
          >
            <AppstoreOutlined aria-hidden />
            <span>{t('cartable.activeDossiers')}</span>
            {rejectedCountText ? <RejectionCountBadge count={rejectedCountText} /> : null}
          </div>
          <div className="mt-1.5 flex items-end justify-between gap-2">
            <div className="text-[30px] leading-[1.1] font-bold tabular-nums text-text-primary">
              {fmtNum(relatedList.length)}
            </div>
            <Sparkline
              values={[2, 3, 3, 4, 3, 5, 4, Math.max(relatedList.length, 1)]}
              className="shrink-0 text-accent"
            />
          </div>
          <div
            className={`mt-1.5 text-[12.5px] ${rejectedCountText ? 'font-semibold text-danger' : 'text-text-muted'}`}
          >
            {rejectedCountText
              ? t('cartable.rejectedRelatedHint', { count: rejectedCountText })
              : t('cartable.acrossStages', { count: fmtNum(activeStageCount) })}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilter('returned')}
          aria-pressed={filter === 'returned'}
          className="sokan-tile lg:col-span-2"
        >
          <div className="flex items-center gap-2 text-[13px] text-warning">
            <RollbackOutlined aria-hidden />
            <span>{t('cartable.returnedCount')}</span>
          </div>
          <div className="mt-1 text-[30px] leading-[1.1] font-bold tabular-nums text-warning">
            {fmtNum(returnedList.length)}
          </div>
          <div className="mt-1.5 text-[12.5px] text-text-muted">{t('cartable.needsRevision')}</div>
        </button>

        <button
          type="button"
          onClick={() => setFilter('completed')}
          aria-pressed={filter === 'completed'}
          className="sokan-tile lg:col-span-3"
        >
          <div className="flex items-center gap-2 text-[13px] text-danger">
            <ClockCircleOutlined aria-hidden />
            <span>{t('cartable.overdueCount')}</span>
          </div>
          <div className="mt-1.5 flex items-end justify-between gap-2">
            <div className="text-[30px] leading-[1.1] font-bold tabular-nums text-danger">
              {fmtNum(lateList.length)}
            </div>
            <Sparkline
              values={[0, 1, 0, 2, 1, 1, 0, lateList.length]}
              className="shrink-0 text-danger"
            />
          </div>
          <div className="mt-1.5 text-[12.5px] text-text-muted">
            {lateList.length > 0 ? t('cartable.hasOverdue') : t('cartable.allOnTime')}
          </div>
        </button>

        <div className="sokan-tile lg:col-span-5">
          <div className="flex items-center gap-2 text-[13px] text-text-muted">
            <BarChartOutlined aria-hidden />
            <span>{t('cartable.stageDistribution')}</span>
          </div>
          <StageFlowChart dossiers={cartableScope} userRoleCode={user?.roleCode} isFa={isFa} />
        </div>

        <div className="sokan-tile lg:col-span-3">
          <div className="flex items-center gap-2 text-[13px] text-text-muted">
            <WalletOutlined aria-hidden />
            <span>{t('cartable.totalValueInFlow')}</span>
          </div>
          <div className="mt-1.5 text-[24px] leading-[1.2] font-bold tabular-nums text-text-primary">
            {totalEstimate.millionRial !== null ? (
              <>
                {formatScaledAmount(totalEstimate.millionRial, isFa)}{' '}
                <small className="text-[13.5px] font-normal text-text-muted">
                  {t('cost.millionRial')}
                </small>
              </>
            ) : (
              t('cartable.unspecified')
            )}
            {totalEstimate.thousandUsd !== null ? (
              <div className="mt-1 text-[14px] font-semibold text-text-secondary">
                {formatScaledAmount(totalEstimate.thousandUsd, isFa)} {t('cost.thousandUsd')}
              </div>
            ) : null}
            {totalEstimate.fxRateRialPerUsd !== null ? (
              <div className="mt-1 text-[12px] font-medium text-text-muted">
                {formatScaledAmount(totalEstimate.fxRateRialPerUsd, isFa)} {t('cost.fxRate')}
              </div>
            ) : null}
          </div>
          <div className="mt-1.5 line-clamp-2 text-[12px] text-text-muted">
            {rialToPersianWords(totalCostRial)}
          </div>
        </div>
      </section>

      {/* Master / Detail Inbox */}
      <section className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_440px] xl:grid-cols-[minmax(0,1fr)_470px]">
        <div className="sokan-card overflow-hidden">
          <div className="flex flex-wrap items-center gap-2.5 border-b border-border-subtle px-4 py-3.5">
            <div className="relative min-w-0 basis-[220px] flex-1">
              <SearchOutlined
                className="pointer-events-none absolute top-1/2 start-3.5 -translate-y-1/2 text-text-faint"
                aria-hidden
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('cartable.searchPlaceholder')}
                aria-label={t('cartable.searchPlaceholder')}
                className="h-[44px] w-full rounded-[12px] border border-border-base bg-bg-subtle ps-10 pe-3 text-[13.5px] text-text-primary outline-none transition-shadow placeholder:text-text-faint focus:border-accent focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--app-accent)_15%,transparent)]"
              />
            </div>

            <div
              className="sokan-seg overflow-x-auto"
              role="group"
              aria-label={t('cartable.filterAriaLabel')}
            >
              {filterOptions.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={filter === opt.key}
                  aria-label={
                    opt.key === 'related' && rejectedCountText
                      ? t('cartable.rejectedRelatedTabAria', { count: rejectedCountText })
                      : undefined
                  }
                  onClick={() => setFilter(opt.key)}
                >
                  {opt.label}
                  {opt.key === 'related' && rejectedCountText ? (
                    <RejectionCountBadge count={rejectedCountText} />
                  ) : null}
                </button>
              ))}
            </div>
          </div>

          {listQuery.isPending ? (
            <div className="flex justify-center py-16">
              <Spin />
            </div>
          ) : filteredList.length > 0 ? (
            <div role="listbox" aria-label={t('cartable.dossiersAriaLabel')}>
              {filteredList.map((dossier) => {
                const isSelected = selectedDossier?.id === dossier.id;
                const stageMeta = getStageMeta(dossier.currentStage);
                const statusPill = getListStatusPill(dossier, isFa);
                const canAct = canUserActOnDossier(dossier, user).allowed;
                const costUsd = sumItemsCostUsd(dossier.items);
                const stageNumDisplay = isFa
                  ? toFaDigits(Math.min(stageMeta.num, 9))
                  : Math.min(stageMeta.num, 9);
                const latestReturn =
                  dossier.status === 'RETURNED'
                    ? ([...dossier.submissions].reverse().find((s) => s.decision === 'RETURN') ??
                      null)
                    : null;
                const actionLabelKey = getCartableActionLabelKey(dossier);
                const showRejectionAlarm =
                  isApplicant &&
                  user !== null &&
                  dossier.status === 'REJECTED' &&
                  !isRejectionAlarmSeen(seenRejectionKeys, user.userId, dossier.id);

                return (
                  <div
                    key={dossier.id}
                    role="option"
                    tabIndex={0}
                    aria-selected={isSelected}
                    onClick={() => selectDossier(dossier)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        selectDossier(dossier);
                      }
                    }}
                    className="sokan-li"
                  >
                    <span
                      className={`w-[6px] self-stretch rounded-full ${getBarToneClass(dossier)}`}
                      aria-hidden
                    />

                    <span className="min-w-0">
                      {latestReturn ? (
                        <span className="mb-1 flex items-center gap-1.5 text-[12.5px] leading-[1.5]">
                          <RollbackOutlined className="shrink-0 text-warning" aria-hidden />
                          <span>
                            <span className="font-semibold text-warning">
                              {t('cartable.returnedBannerTitle')}
                            </span>
                            <span className="font-thin text-text-primary">
                              {' '}
                              ({getStageMeta(latestReturn.stage).title})
                            </span>
                          </span>
                        </span>
                      ) : null}
                      <span className="sokan-code block">{dossier.trackingCode}</span>
                      <span className="mt-0.5 block text-[14.5px] leading-[1.6] font-medium text-text-primary">
                        {dossier.title}
                      </span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className={`sokan-pill ${getUrgencyClass(dossier.urgency)}`}>
                          {URGENCY_LABELS[dossier.urgency]}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-[8px] bg-chip px-2 text-[12px] leading-[24px] text-text-secondary">
                          <BankOutlined className="text-[11px]" aria-hidden />
                          {dossier.applicantUnitId}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-[8px] bg-chip px-2 text-[12px] leading-[24px] text-text-secondary">
                          <ProductOutlined className="text-[11px]" aria-hidden />
                          {t('cartable.itemsCount', { count: fmtNum(dossier.items.length) })}
                        </span>
                        <span
                          className="inline-flex items-center gap-1 rounded-[8px] bg-chip px-2 text-[12px] leading-[24px] text-text-secondary"
                          title={t('cartable.factRegisteredAt')}
                        >
                          <ClockCircleOutlined className="text-[11px]" aria-hidden />
                          <span>{t('cartable.chipRegisteredAt')}</span>
                          <span dir="ltr">{formatCalendarDate(dossier.registeredAt, locale)}</span>
                        </span>
                        <span
                          className="inline-flex items-center gap-1 rounded-[8px] bg-chip px-2 text-[12px] leading-[24px] text-text-secondary"
                          title={t('cartable.factStageEnteredAt')}
                        >
                          <InboxOutlined className="text-[11px]" aria-hidden />
                          <span>{t('cartable.chipStageEnteredAt')}</span>
                          <span dir="ltr">
                            {formatCalendarDate(dossier.stageEnteredAt, locale)}
                          </span>
                        </span>
                        {dossier.requiresJahadVerification ? (
                          <span className="inline-flex items-center gap-1 rounded-[8px] bg-purple-soft px-2 text-[12px] leading-[24px] text-purple">
                            <ExperimentOutlined className="text-[11px]" aria-hidden />
                            {t('cartable.researchRoute')}
                          </span>
                        ) : null}
                      </span>
                    </span>

                    <span className="flex shrink-0 flex-col items-end gap-1.5 text-end">
                      <span className="inline-flex items-center gap-1.5">
                        {showRejectionAlarm ? (
                          <span
                            className="size-2.5 shrink-0 rounded-full bg-danger"
                            role="status"
                            aria-label={t('cartable.rejectionAlarm')}
                          />
                        ) : null}
                        <span className={`sokan-pill ${statusPill.cls}`}>{statusPill.label}</span>
                      </span>
                      <span className="text-[12.5px] font-medium text-text-primary">
                        {stageNumDisplay}. {stageMeta.title}
                      </span>
                      <StageProgressSegments dossier={dossier} />
                      <span className="text-[12px] tabular-nums text-text-muted">
                        <CostEstimateFigures
                          totalRial={dossier.estimatedCostRial}
                          totalUsd={costUsd}
                          isFa={isFa}
                          className="inline-flex flex-col items-end gap-0.5"
                        />
                      </span>
                      {canAct ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenDesk(dossier.id);
                          }}
                          className={`inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-[10px] border px-3 text-[12px] font-medium transition-opacity hover:opacity-90 ${
                            actionLabelKey === 'actOnDossier'
                              ? 'border-brand bg-brand text-on-primary'
                              : 'border-accent bg-accent text-white'
                          }`}
                        >
                          <EditOutlined aria-hidden />
                          <span>{t(`needRequests.${actionLabelKey}`)}</span>
                        </button>
                      ) : null}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="px-6 py-14 text-center text-[13.5px] text-text-muted">
              <InboxOutlined className="mb-2 text-[38px] opacity-40" aria-hidden />
              <div className="font-semibold text-text-primary">{t('cartable.emptyTitle')}</div>
              <div className="mt-1 text-[12.5px]">{t('cartable.emptyDescription')}</div>
            </div>
          )}
        </div>

        <CartablePreviewPanel
          dossier={selectedDossier}
          canAct={selectedDossier ? canUserActOnDossier(selectedDossier, user).allowed : false}
          isFa={isFa}
          onOpenDesk={handleOpenDesk}
          onPrint={(d) => setPrintDossier(d)}
        />
      </section>

      {printDossier ? (
        <PrintPreviewModal
          open={Boolean(printDossier)}
          dossier={printDossier}
          onClose={() => setPrintDossier(null)}
        />
      ) : null}
    </div>
  );
}
