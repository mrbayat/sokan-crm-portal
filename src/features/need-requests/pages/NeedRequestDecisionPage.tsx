import {
  AppstoreOutlined,
  ArrowLeftOutlined,
  BankOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  CopyOutlined,
  DollarOutlined,
  DownloadOutlined,
  EditOutlined,
  FileTextOutlined,
  FlagOutlined,
  HistoryOutlined,
  LockOutlined,
  PaperClipOutlined,
  PrinterOutlined,
  RollbackOutlined,
  SafetyCertificateOutlined,
  TagOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Card, Input, Spin } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { sessionQueryOptions, SignatureStamp } from '@/features/auth';
import { EmptyState } from '@/shared/components/EmptyState';
import { ExpandableText } from '@/shared/components/ExpandableText';
import { isHttpError } from '@/shared/api/problemDetails';
import {
  needRequestDetailQueryOptions,
  useCancelNeedRequestMutation,
  useDecideCancelRequestMutation,
  useSubmitStageDecisionMutation,
} from '../api/needRequestApi';
import { CancelReasonModal } from '../components/CancelReasonModal';
import { DeskInsightsRail } from '../components/DeskInsightsRail';
import { DeskWorkflowRail } from '../components/DeskWorkflowRail';
import { Phase1CompletedView } from '../components/Phase1CompletedView';
import { PrintPreviewModal } from '../components/PrintPreviewModal';
import { ReturnedStageRecord } from '../components/ReturnedStageRecord';
import { SignatureModal } from '../components/SignatureModal';
import { StageHistoryDrawer } from '../components/StageHistoryDrawer';
import { StageWorkflowForm } from '../components/StageWorkflowForm';
import type { NeedRequestDossier, WorkflowStageCode } from '../schemas/needRequestSchemas';
import {
  STAGE_FORM_CONFIGS,
  type ActionablePhase1StageCode,
} from '../schemas/stageWorkflowSchemas';
import { getSubmissionFinalOpinion } from '../utils/stageSubmissionDisplay';
import { canDecideCancelRequest, ownerCancelMode } from '../services/needRequestLifecycle';
import {
  buildCostEstimateView,
  canUserActOnDossier,
  DOCUMENT_TYPE_OPTIONS,
  formatFileSize,
  formatItemQuantity,
  formatRial,
  formatScaledAmount,
  getJalaliIntervalInfo,
  getStageMeta,
  isTerminalStage,
  ITEM_UNIT_OPTIONS,
  PURCHASE_TYPE_LABELS,
  STAGE_MAP,
  sumItemsCostUsd,
  toFaDigits,
  URGENCY_LABELS,
} from '../utils/needRequestFormatters';

type DeskTab = 'summary' | 'defects' | 'items' | 'docs' | 'log';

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
  if (dossier.reviewDeadline.isOverdue) {
    return { cls: 'sokan-pill--bad', label: isFa ? 'تأخیردار' : 'Overdue' };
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

function getExtClass(fileName: string): string {
  const ext = (fileName.split('.').pop() ?? '').toLowerCase();
  if (ext === 'pdf') return 'sokan-fx--pdf';
  if (ext === 'xls' || ext === 'xlsx') return 'sokan-fx--xls';
  if (ext === 'doc' || ext === 'docx') return 'sokan-fx--doc';
  if (ext === 'png' || ext === 'jpg' || ext === 'jpeg') return 'sokan-fx--img';
  return '';
}

function CaseProgressRing({ stageNum, isFa }: { stageNum: number; isFa: boolean }) {
  const size = 84;
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.max(0, Math.min(1, stageNum / 9));
  const offset = circumference * (1 - ratio);

  return (
    <div className="relative h-[84px] w-[84px] shrink-0">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{ transform: 'rotate(-90deg)' }}
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--app-chip)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--app-gold-2)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-tight">
        <b className="text-[22px] font-bold text-text-primary">
          {isFa ? toFaDigits(stageNum) : stageNum}
        </b>
        <small className="text-[11px] text-text-muted">{isFa ? 'از ۹' : 'of 9'}</small>
      </div>
    </div>
  );
}

export function NeedRequestDecisionPage() {
  const { id = '' } = useParams();
  const { t, i18n } = useTranslation('common');
  const { message } = App.useApp();
  const navigate = useNavigate();

  const [expertNote, setExpertNote] = useState('');
  const [activeTab, setActiveTab] = useState<DeskTab>('summary');
  const [signOpen, setSignOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [historyStage, setHistoryStage] = useState<WorkflowStageCode | null>(null);
  const [documentFormOpenId, setDocumentFormOpenId] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);

  const isFa = i18n.language === 'fa';
  const sessionQuery = useQuery(sessionQueryOptions);
  const detailQuery = useQuery(needRequestDetailQueryOptions(id));
  const decisionMutation = useSubmitStageDecisionMutation(id);
  const cancelMutation = useCancelNeedRequestMutation(id);
  const decideCancelMutation = useDecideCancelRequestMutation(id);

  const user = sessionQuery.data ?? null;
  const dossier = detailQuery.data;

  if (detailQuery.isPending) {
    return (
      <div className="flex justify-center py-16">
        <Spin size="large" />
      </div>
    );
  }

  if (!dossier) {
    return (
      <Card variant="outlined">
        <EmptyState
          action={
            <Button type="primary" onClick={() => void navigate('/')}>
              {t('needRequests.backToCartable')}
            </Button>
          }
        />
      </Card>
    );
  }

  const perm = canUserActOnDossier(dossier, user);
  const stageMeta = getStageMeta(dossier.currentStage);
  const interval = getJalaliIntervalInfo(dossier.requiredDate);
  const statusPill = getStatusPill(dossier, isFa);
  const clampedStageNum = Math.min(Math.max(stageMeta.num, 1), 9);
  const costUsd = sumItemsCostUsd(dossier.items);
  const estimate = buildCostEstimateView(dossier.estimatedCostRial, costUsd);
  const cancelMode = ownerCancelMode(dossier, user?.userId);
  const showCancelDecision = canDecideCancelRequest(dossier, user?.roleCode);
  const visibleCancelReason = dossier.cancelReason ?? dossier.cancelRequest?.reason ?? null;
  const latestReturn = [...dossier.submissions].reverse().find((s) => s.decision === 'RETURN');
  const latestReturnOpinion = latestReturn ? getSubmissionFinalOpinion(latestReturn) : undefined;
  const isApplicantReturn =
    dossier.status === 'RETURNED' &&
    dossier.currentStage === 'NEED_REGISTRATION' &&
    user?.roleCode === 'ROLE_APPLICANT_UNIT' &&
    Boolean(latestReturn);
  const isDocumentReturn =
    dossier.status === 'RETURNED' &&
    dossier.currentStage === 'DOCUMENT_COMPLETION' &&
    Boolean(latestReturn);
  const documentFormOpen = documentFormOpenId === dossier.id;
  const reviewingReturnedStage = isApplicantReturn || (isDocumentReturn && !documentFormOpen);
  const returnedStageTitle = latestReturn
    ? getStageMeta(latestReturn.stage).title
    : stageMeta.title;

  const fmtNum = (n: number | string) => (isFa ? toFaDigits(n) : String(n));
  const fmtMoney = (n: number) => (isFa ? formatRial(n) : n.toLocaleString('en-US'));

  const isPhase1Completed =
    dossier.currentStage === 'PHASE1_COMPLETED' || dossier.status === 'COMPLETED';
  const actionableStageCode: ActionablePhase1StageCode | null =
    dossier.currentStage in STAGE_FORM_CONFIGS
      ? (dossier.currentStage as ActionablePhase1StageCode)
      : null;
  const isModularStageActionable =
    Boolean(actionableStageCode) && perm.allowed && Boolean(user) && !isPhase1Completed;

  const stageHistorySubmissions = historyStage
    ? dossier.submissions
        .filter((s) => s.stage === historyStage)
        .sort((a, b) => b.revision - a.revision)
    : [];
  const activeSubmission = stageHistorySubmissions[0] ?? null;

  const unitLabel = (code: string) =>
    ITEM_UNIT_OPTIONS.find((u) => u.value === code)?.label ?? code;
  const docTypeLabel = (code: string) =>
    DOCUMENT_TYPE_OPTIONS.find((d) => d.value === code)?.label ?? code;

  const handleCopyCode = () => {
    void navigator.clipboard?.writeText(dossier.trackingCode).catch(() => undefined);
    message.success(t('needRequests.copiedToast', { code: dossier.trackingCode }));
  };

  const handleConfirmDecision = async () => {
    const updated = await decisionMutation.mutateAsync({
      note: expertNote,
      lockVersion: dossier.lockVersion,
    });
    setSignOpen(false);
    setExpertNote('');
    message.success(`پرونده به «${getStageMeta(updated.currentStage).title}» منتقل شد.`);
  };

  const handleCancelRequest = async (reason: string) => {
    try {
      await cancelMutation.mutateAsync({ reason });
      setCancelOpen(false);
      message.success(t('needRequests.cancelRequested'));
    } catch (error) {
      message.error(isHttpError(error) ? error.message : t('errors.network'));
    }
  };

  const handleCancelDecision = async (decision: 'APPROVE' | 'REJECT') => {
    try {
      await decideCancelMutation.mutateAsync({ decision });
      message.success(
        decision === 'APPROVE'
          ? t('needRequests.cancelApproved')
          : t('needRequests.cancelRejected'),
      );
    } catch (error) {
      message.error(isHttpError(error) ? error.message : t('errors.network'));
    }
  };

  const handleDownloadAttachment = (fileName: string, docType: string) => {
    const blob = new Blob([`سامانه سُکان\nنام فایل: ${fileName}\nنوع مدرک: ${docType}`], {
      type: 'application/octet-stream',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    message.info(`دریافت فایل «${fileName}» آغاز شد.`);
  };

  const userInitial = user?.fullName
    ? (user.fullName.trim().split(/\s+/).slice(-1)[0]?.charAt(0) ?? 'س')
    : 'س';

  const tabs: {
    key: DeskTab;
    label: string;
    icon: React.ReactNode;
    count?: number | undefined;
    warn?: boolean | undefined;
  }[] = [
    { key: 'summary', label: t('desk.tabSummary'), icon: <FileTextOutlined /> },
    ...(dossier.status === 'RETURNED' && latestReturn && !isApplicantReturn && !isDocumentReturn
      ? [
          {
            key: 'defects' as const,
            label: t('desk.tabDefects'),
            icon: <FlagOutlined />,
            count: 1,
            warn: true,
          },
        ]
      : []),
    {
      key: 'items',
      label: t('desk.tabItems'),
      icon: <AppstoreOutlined />,
      count: dossier.items.length,
    },
    {
      key: 'docs',
      label: t('desk.tabDocs'),
      icon: <PaperClipOutlined />,
      count: dossier.attachments.length,
    },
    {
      key: 'log',
      label: t('desk.tabLog'),
      icon: <HistoryOutlined />,
      count: dossier.submissions.length,
    },
  ];

  const effectiveTab = tabs.some((tab) => tab.key === activeTab) ? activeTab : 'summary';

  const renderTabBody = () => {
    if (effectiveTab === 'defects' && latestReturn) {
      return (
        <div className="sokan-note sokan-note--warn">
          <RollbackOutlined className="mt-1 shrink-0" aria-hidden />
          <div className="min-w-0 flex-1">
            <b className="block font-semibold">
              {STAGE_MAP[latestReturn.stage]?.title ?? latestReturn.stage}
            </b>
            {latestReturnOpinion ? <ExpandableText text={latestReturnOpinion} lines={3} /> : null}
          </div>
        </div>
      );
    }

    if (effectiveTab === 'items') {
      return (
        <div className="overflow-x-auto">
          <table className="sokan-table">
            <thead>
              <tr>
                <th>{t('desk.colIndex')}</th>
                <th>{t('desk.colItemName')}</th>
                <th>{t('desk.colQuantity')}</th>
                <th>{t('desk.colUnitPrice')}</th>
                <th>{t('desk.colTotal')}</th>
              </tr>
            </thead>
            <tbody>
              {dossier.items.map((item, idx) => {
                const unitPrice = item.unitPriceRial ?? 0;
                const unitPriceUsd = item.unitPriceUsd ?? 0;
                const rowTotal = unitPrice * item.quantity;
                const rowTotalUsd = unitPriceUsd * item.quantity;
                return (
                  <tr key={item.id ?? idx}>
                    <td className="tabular-nums">{fmtNum(idx + 1)}</td>
                    <td>
                      <b className="font-medium text-text-primary">{item.name}</b>
                      {item.specifications ? (
                        <div className="text-[11.5px] text-text-muted">{item.specifications}</div>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap tabular-nums">
                      {formatItemQuantity(item.quantity, isFa)} {unitLabel(item.unit)}
                    </td>
                    <td className="whitespace-nowrap tabular-nums">
                      <div>{unitPrice > 0 ? fmtMoney(Math.round(unitPrice / 1_000_000)) : '—'}</div>
                      {unitPriceUsd > 0 ? (
                        <div className="text-[11px] text-text-muted">
                          {fmtMoney(unitPriceUsd)} {isFa ? 'دلار' : 'USD'}
                        </div>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap font-semibold tabular-nums text-text-primary">
                      <div>{rowTotal > 0 ? fmtMoney(Math.round(rowTotal / 1_000_000)) : '—'}</div>
                      {rowTotalUsd > 0 ? (
                        <div className="text-[11px] font-normal text-text-muted">
                          {fmtMoney(rowTotalUsd)} {isFa ? 'دلار' : 'USD'}
                        </div>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      );
    }

    if (effectiveTab === 'docs') {
      if (dossier.attachments.length === 0) {
        return <EmptyState />;
      }
      return (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {dossier.attachments.map((att) => {
            const ext = (att.fileName.split('.').pop() ?? 'FILE').toUpperCase().slice(0, 4);
            return (
              <div key={att.fileId} className="sokan-file">
                <span className={`sokan-fx ${getExtClass(att.fileName)}`}>{ext}</span>
                <div className="min-w-0 flex-1">
                  <b className="block truncate text-[13px] font-medium text-text-primary">
                    {att.fileName}
                  </b>
                  <small className="block text-[11.5px] text-text-muted">
                    {docTypeLabel(att.documentType)} · {formatFileSize(att.fileSizeBytes)} · v
                    {fmtNum(att.version)}
                  </small>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadAttachment(att.fileName, att.documentType)}
                  aria-label={`${t('needRequests.downloadFile')} ${att.fileName}`}
                  className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-[10px] border border-border-base bg-bg-surface text-text-secondary transition-colors hover:bg-chip"
                >
                  <DownloadOutlined aria-hidden />
                </button>
              </div>
            );
          })}
        </div>
      );
    }

    if (effectiveTab === 'log') {
      return (
        <div className="space-y-3">
          {dossier.submissions.length === 0 ? (
            <div className="py-6 text-center text-[13px] text-text-muted">{t('desk.noEvents')}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="sokan-table">
                <thead>
                  <tr>
                    <th>{t('desk.colStage')}</th>
                    <th>{t('desk.colActor')}</th>
                    <th>{t('desk.colTime')}</th>
                    <th>{t('desk.colSignature')}</th>
                  </tr>
                </thead>
                <tbody>
                  {dossier.submissions.map((sub) => {
                    const st = STAGE_MAP[sub.stage];
                    return (
                      <tr
                        key={sub.id}
                        onClick={() => setHistoryStage(sub.stage)}
                        className="cursor-pointer"
                      >
                        <td className="font-medium text-text-primary">
                          {st ? `${fmtNum(st.num)}. ${st.title}` : sub.stage}
                        </td>
                        <td>{sub.actor.fullName}</td>
                        <td className="whitespace-nowrap text-text-muted">{sub.signedAt}</td>
                        <td>
                          <SignatureStamp
                            fullName={sub.actor.fullName}
                            markClassName="h-7 w-auto max-w-[90px] object-contain"
                            nameClassName="mt-0.5 text-[9px] font-semibold text-slate-700"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="sokan-dg">
        <div className="sokan-di sokan-di--full min-w-0">
          <small className="block text-[12px] text-text-muted">{t('desk.fieldInitialDesc')}</small>
          <ExpandableText
            text={dossier.initialDescription}
            lines={4}
            className="mt-0.5 text-[13.5px] leading-[1.85] font-medium text-text-primary"
          />
        </div>
        <div className="sokan-di sokan-di--full min-w-0">
          <small className="block text-[12px] text-text-muted">{t('desk.fieldNecessity')}</small>
          <ExpandableText
            text={dossier.necessity}
            lines={4}
            className="mt-0.5 text-[13.5px] leading-[1.85] font-medium text-text-primary"
          />
        </div>
        <div className="sokan-di">
          <small className="block text-[12px] text-text-muted">{t('desk.fieldUnit')}</small>
          <b className="block text-[13.5px] font-medium text-text-primary">
            {dossier.applicantUnitId}
          </b>
        </div>
        <div className="sokan-di">
          <small className="block text-[12px] text-text-muted">{t('desk.fieldDomain')}</small>
          <b className="block text-[13.5px] font-medium text-text-primary">
            {dossier.requestDomainId}
          </b>
        </div>
        <div className="sokan-di">
          <small className="block text-[12px] text-text-muted">{t('desk.fieldRequiredDate')}</small>
          <b className="block text-[13.5px] font-medium text-text-primary">
            <span dir="ltr">{dossier.requiredDate}</span> ({interval.text})
          </b>
        </div>
        <div className="sokan-di">
          <small className="block text-[12px] text-text-muted">
            {t('needRequests.purchaseTypeLabel')}
          </small>
          <b className="block text-[13.5px] font-medium text-text-primary">
            {PURCHASE_TYPE_LABELS[dossier.purchaseType]}
          </b>
        </div>
        <div className="sokan-di sokan-di--full">
          <small className="block text-[12px] text-text-muted">
            {t('desk.fieldUtilizationLocation')}
          </small>
          <b className="block text-[13.5px] font-medium text-text-primary">
            {dossier.targetUtilizationLocation}
          </b>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Breadcrumb bar over command band */}
      <div className="no-print flex flex-wrap items-center gap-2.5 text-[13px] text-[#a9b6d3]">
        <button
          type="button"
          onClick={() => void navigate('/')}
          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[10px] border-0 bg-transparent px-2.5 text-[13px] font-medium text-white transition-colors hover:bg-white/10"
        >
          <ArrowLeftOutlined className="rtl-mirror" aria-hidden />
          <span>{t('needRequests.backToCartable')}</span>
        </button>
        <span className="opacity-50">/</span>
        <span className="truncate font-medium text-[#e7c96b]">{dossier.title}</span>
      </div>

      {/* 3-Column Decision Desk */}
      <div className="sokan-desk-grid">
        <DeskWorkflowRail
          dossier={dossier}
          isFa={isFa}
          onSelectStage={(stageCode) => setHistoryStage(stageCode)}
        />

        <div className="min-w-0 space-y-4">
          {/* Case Header Card */}
          <section className="sokan-card overflow-hidden">
            <div className="sokan-case-head flex flex-wrap items-start gap-4 p-5 sm:flex-nowrap sm:p-6">
              <CaseProgressRing stageNum={clampedStageNum} isFa={isFa} />

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border-0 bg-accent-soft px-2 py-0.5 text-accent transition-opacity hover:opacity-85"
                  >
                    <CopyOutlined className="text-[11px]" aria-hidden />
                    <span className="sokan-code text-[12px] text-accent">
                      {dossier.trackingCode}
                    </span>
                  </button>
                  <span className={`sokan-pill ${statusPill.cls}`}>{statusPill.label}</span>
                  <span className={`sokan-pill ${getUrgencyClass(dossier.urgency)}`}>
                    {URGENCY_LABELS[dossier.urgency]}
                  </span>
                </div>
                <h1 className="mt-2 mb-0 text-[22px] leading-[1.5] font-bold text-text-primary sm:text-[24px]">
                  {dossier.title}
                </h1>
              </div>

              <button
                type="button"
                onClick={() => setPrintOpen(true)}
                className="no-print inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-2 rounded-[12px] border border-border-base bg-bg-surface px-4 text-[13.5px] font-medium text-text-primary transition-colors hover:bg-chip"
              >
                <PrinterOutlined aria-hidden />
                <span>{t('needRequests.printA4')}</span>
              </button>
            </div>

            <div className="sokan-kvs">
              <div>
                <small className="mb-0.5 flex items-center gap-1.5 text-[11.5px] text-text-muted">
                  <TagOutlined aria-hidden />
                  <span>{t('desk.stageLabel')}</span>
                </small>
                <b className="text-[13.5px] font-semibold text-text-primary">
                  {t('desk.stageOfNine', { stage: fmtNum(clampedStageNum) })}
                </b>
              </div>
              <div>
                <small className="mb-0.5 flex items-center gap-1.5 text-[11.5px] text-text-muted">
                  <UserOutlined aria-hidden />
                  <span>{t('desk.ownerLabel')}</span>
                </small>
                <b className="block truncate text-[13px] font-semibold text-text-primary">
                  {stageMeta.roleLabel}
                </b>
              </div>
              <div>
                <small className="mb-0.5 flex items-center gap-1.5 text-[11.5px] text-text-muted">
                  <BankOutlined aria-hidden />
                  <span>{t('desk.unitLabel')}</span>
                </small>
                <b className="block truncate text-[13px] font-semibold text-text-primary">
                  {dossier.applicantUnitId}
                </b>
              </div>
              <div>
                <small className="mb-0.5 flex items-center gap-1.5 text-[11.5px] text-text-muted">
                  <DollarOutlined aria-hidden />
                  <span>{t('desk.estimateLabel')}</span>
                </small>
                <b className="block text-[13.5px] font-semibold tabular-nums text-text-primary">
                  {estimate.millionRial !== null
                    ? `${formatScaledAmount(estimate.millionRial, isFa)} ${t('cost.millionRial')}`
                    : '—'}
                </b>
                {estimate.thousandUsd !== null ? (
                  <span className="mt-0.5 block text-[12px] font-medium tabular-nums text-text-secondary">
                    {formatScaledAmount(estimate.thousandUsd, isFa)} {t('cost.thousandUsd')}
                  </span>
                ) : null}
                {estimate.fxRateRialPerUsd !== null ? (
                  <span className="mt-0.5 block text-[12px] font-medium tabular-nums text-text-secondary">
                    {formatScaledAmount(estimate.fxRateRialPerUsd, isFa)} {t('cost.fxRate')}
                  </span>
                ) : null}
              </div>
              <div>
                <small className="mb-0.5 flex items-center gap-1.5 text-[11.5px] text-text-muted">
                  <AppstoreOutlined aria-hidden />
                  <span>{t('desk.itemsLabel')}</span>
                </small>
                <b className="text-[13.5px] font-semibold text-text-primary">
                  {t('desk.itemsUnit', { count: fmtNum(dossier.items.length) })}
                </b>
              </div>
              <div>
                <small className="mb-0.5 flex items-center gap-1.5 text-[11.5px] text-text-muted">
                  <ClockCircleOutlined aria-hidden />
                  <span>{t('desk.deadlineLabel')}</span>
                </small>
                <b
                  className={`text-[13px] font-semibold ${
                    dossier.reviewDeadline.isOverdue ? 'text-danger' : 'text-text-primary'
                  }`}
                >
                  {dossier.reviewDeadline.label}
                </b>
              </div>
            </div>
            {visibleCancelReason ? (
              <div
                className={`border-t px-5 py-3.5 sm:px-6 ${
                  dossier.cancelRequest?.status === 'PENDING'
                    ? 'border-warning/30 bg-warning/10'
                    : 'border-danger/25 bg-danger/5'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <CloseCircleOutlined
                    className={
                      dossier.cancelRequest?.status === 'PENDING' ? 'text-warning' : 'text-danger'
                    }
                    aria-hidden
                  />
                  <b className="text-[13px] font-semibold text-text-primary">
                    {t('needRequests.cancelReasonLabel')}
                  </b>
                  {dossier.cancelRequest?.status === 'PENDING' ? (
                    <span className="sokan-pill sokan-pill--warn text-[11.5px]">
                      {t('needRequests.cancelPending')}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1.5 mb-0 whitespace-pre-wrap text-[13px] leading-[1.6] text-text-secondary">
                  {visibleCancelReason}
                </p>
              </div>
            ) : null}
            {cancelMode || showCancelDecision || dossier.status === 'DRAFT' ? (
              <div className="no-print flex flex-wrap items-center justify-end gap-2.5 border-t border-border-subtle px-5 py-3.5 sm:px-6">
                {dossier.status === 'DRAFT' ? (
                  <button
                    type="button"
                    onClick={() => void navigate(`/need-requests/new?draft=${dossier.id}`)}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[12px] border border-accent bg-accent px-4 text-[13.5px] font-medium text-white transition-opacity hover:opacity-90"
                  >
                    <EditOutlined aria-hidden />
                    <span>{t('needRequests.continueDraft')}</span>
                  </button>
                ) : null}
                {cancelMode ? (
                  <button
                    type="button"
                    onClick={() => setCancelOpen(true)}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[12px] border border-danger/35 bg-danger/10 px-4 text-[13.5px] font-medium text-danger transition-colors hover:bg-danger/15"
                  >
                    <CloseCircleOutlined aria-hidden />
                    <span>{t('needRequests.requestCancel')}</span>
                  </button>
                ) : null}
                {showCancelDecision ? (
                  <>
                    <button
                      type="button"
                      disabled={decideCancelMutation.isPending}
                      onClick={() => void handleCancelDecision('APPROVE')}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[12px] border border-danger bg-danger px-4 text-[13.5px] font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <CheckOutlined aria-hidden />
                      <span>{t('needRequests.approveCancel')}</span>
                    </button>
                    <button
                      type="button"
                      disabled={decideCancelMutation.isPending}
                      onClick={() => void handleCancelDecision('REJECT')}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[12px] border border-border-base bg-bg-surface px-4 text-[13.5px] font-medium text-text-primary transition-colors hover:bg-chip disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <CloseCircleOutlined aria-hidden />
                      <span>{t('needRequests.rejectCancel')}</span>
                    </button>
                  </>
                ) : null}
              </div>
            ) : null}
          </section>

          {/* Tabs Card */}
          <section className="sokan-card overflow-hidden">
            <div className="sokan-tabs" role="tablist">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={effectiveTab === tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`sokan-tab ${tab.warn ? 'sokan-tab--warn' : ''}`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.count !== undefined ? (
                    <span className="sokan-tab-cnt">{fmtNum(tab.count)}</span>
                  ) : null}
                </button>
              ))}
            </div>
            <div className="sokan-card-body" role="tabpanel">
              {renderTabBody()}
            </div>
          </section>

          {/* Action Form Card */}
          <section className="sokan-card overflow-hidden">
            <div className="sokan-card-header">
              <h2 className="m-0 flex items-center gap-2.5 text-[15px] font-medium text-text-primary">
                <span
                  className={`sokan-icon-tile ${perm.allowed ? 'bg-accent-soft text-accent' : ''}`}
                  aria-hidden
                >
                  <SafetyCertificateOutlined />
                </span>
                <span>
                  <span className="block font-semibold">
                    {reviewingReturnedStage
                      ? t('desk.returnedStageTitle', { stage: returnedStageTitle })
                      : t('desk.actionFormTitle', { stage: stageMeta.title })}
                  </span>
                  <small className="block text-[12px] font-normal text-text-muted">
                    {reviewingReturnedStage
                      ? t('desk.returnedStageSub')
                      : perm.allowed
                        ? t('desk.actionFormEditableSub')
                        : t('desk.actionFormReadOnlySub', { role: stageMeta.roleLabel })}
                  </small>
                </span>
              </h2>
              <span
                className={`sokan-pill ${perm.allowed && !reviewingReturnedStage ? 'sokan-pill--accent' : 'sokan-pill--muted'}`}
              >
                {reviewingReturnedStage
                  ? t('needRequests.readOnly')
                  : perm.allowed
                    ? t('needRequests.yourTurn')
                    : t('needRequests.readOnly')}
              </span>
            </div>

            <div className="sokan-card-body">
              {(isApplicantReturn || isDocumentReturn) && latestReturn ? (
                <div className={documentFormOpen ? 'mb-4' : undefined}>
                  <ReturnedStageRecord submission={latestReturn} isFa={isFa} />
                </div>
              ) : null}

              {latestReturn &&
              !isApplicantReturn &&
              !isDocumentReturn &&
              dossier.status !== 'RETURNED' &&
              (latestReturn.returnTargetStage === dossier.currentStage ||
                latestReturn.stage === dossier.currentStage) ? (
                <div className="sokan-note sokan-note--warn mb-4">
                  <RollbackOutlined className="mt-1 shrink-0" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <b className="block font-semibold">
                      {STAGE_MAP[latestReturn.stage]?.title ?? latestReturn.stage}
                    </b>
                    {latestReturnOpinion ? (
                      <ExpandableText text={latestReturnOpinion} lines={3} />
                    ) : null}
                  </div>
                </div>
              ) : null}

              {!reviewingReturnedStage &&
                (isPhase1Completed ? (
                  <Phase1CompletedView
                    dossier={dossier}
                    isFa={isFa}
                    onPrint={() => setPrintOpen(true)}
                    onDownloadAttachment={handleDownloadAttachment}
                  />
                ) : isModularStageActionable && actionableStageCode && user ? (
                  <StageWorkflowForm
                    key={`${dossier.id}-${actionableStageCode}`}
                    stageCode={actionableStageCode}
                    dossier={dossier}
                    user={user}
                    onRefreshDossier={() => void detailQuery.refetch()}
                  />
                ) : perm.allowed ? (
                  <div>
                    <label className="mb-2 block text-[13px] font-medium text-text-primary">
                      {t('needRequests.expertNoteLabel')}
                    </label>
                    <Input.TextArea
                      rows={4}
                      value={expertNote}
                      onChange={(e) => setExpertNote(e.target.value)}
                      placeholder={t('needRequests.expertNotePlaceholder')}
                    />
                  </div>
                ) : (
                  <div className="sokan-note sokan-note--warn">
                    <LockOutlined className="mt-1 shrink-0" aria-hidden />
                    <span>{perm.reason}</span>
                  </div>
                ))}
            </div>
          </section>

          {/* Sticky Bottom Action Bar */}
          {isApplicantReturn ? (
            <div
              className="sokan-actionbar no-print"
              role="region"
              aria-label={t('needRequests.colAction')}
            >
              <button
                type="button"
                onClick={() => void navigate(`/need-requests/new?resubmit=${dossier.id}`)}
                className="sokan-btn-gold ms-auto inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-[14px] px-5 text-[14.5px] font-semibold transition-all"
              >
                <span>{t('needRequests.reviseRequest')}</span>
              </button>
            </div>
          ) : isDocumentReturn && !documentFormOpen && perm.allowed ? (
            <div
              className="sokan-actionbar no-print"
              role="region"
              aria-label={t('needRequests.colAction')}
            >
              <button
                type="button"
                onClick={() => setDocumentFormOpenId(dossier.id)}
                className="sokan-btn-gold ms-auto inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-[14px] px-5 text-[14.5px] font-semibold transition-all"
              >
                <span>{t('needRequests.completeDocuments')}</span>
              </button>
            </div>
          ) : perm.allowed && user && !isModularStageActionable && !isPhase1Completed ? (
            <div
              className="sokan-actionbar no-print"
              role="region"
              aria-label={t('needRequests.colAction')}
            >
              <div className="me-auto flex items-center gap-2.5">
                <span
                  className={`grid size-[36px] shrink-0 place-items-center rounded-full text-[13px] font-semibold ${
                    user.roleCode === 'ROLE_LOGISTICS_CMD'
                      ? 'sokan-av-gold'
                      : 'bg-white text-[#06122b]'
                  }`}
                >
                  {userInitial}
                </span>
                <div className="leading-tight">
                  <b className="block text-[13px] font-semibold text-white">{user.fullName}</b>
                  <small className="block text-[11px] text-white/70">
                    {t('desk.actingStageSub', { stage: fmtNum(clampedStageNum) })}
                  </small>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSignOpen(true)}
                className="sokan-btn-gold inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-[14px] px-5 text-[14.5px] font-semibold transition-all"
              >
                <SafetyCertificateOutlined aria-hidden />
                <span>{t('needRequests.approveAndAdvance')}</span>
              </button>
            </div>
          ) : null}
        </div>

        <DeskInsightsRail dossier={dossier} isFa={isFa} />
      </div>

      {user ? (
        <SignatureModal
          open={signOpen}
          user={user}
          loading={decisionMutation.isPending}
          onCancel={() => setSignOpen(false)}
          onConfirm={() => void handleConfirmDecision()}
        />
      ) : null}

      <StageHistoryDrawer
        open={Boolean(historyStage)}
        stageCode={historyStage}
        submission={activeSubmission}
        submissions={stageHistorySubmissions}
        registeredAt={dossier.registeredAt}
        stageEnteredAt={dossier.stageEnteredAt}
        onClose={() => setHistoryStage(null)}
      />
      <CancelReasonModal
        open={cancelOpen}
        title={t('needRequests.requestCancel')}
        confirmLabel={t('needRequests.requestCancel')}
        loading={cancelMutation.isPending}
        onClose={() => setCancelOpen(false)}
        onSubmit={(reason) => void handleCancelRequest(reason)}
      />

      <PrintPreviewModal open={printOpen} dossier={dossier} onClose={() => setPrintOpen(false)} />
    </div>
  );
}
