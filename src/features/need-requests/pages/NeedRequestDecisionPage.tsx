import {
  CheckOutlined,
  CopyOutlined,
  DownloadOutlined,
  LockOutlined,
  PrinterOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Alert, App, Button, Card, Input, Spin, Tabs, Tag, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { sessionQueryOptions } from '@/features/auth';
import { EmptyState } from '@/shared/components/EmptyState';
import {
  needRequestDetailQueryOptions,
  useSubmitStageDecisionMutation,
} from '../api/needRequestApi';
import { PrintPreviewModal } from '../components/PrintPreviewModal';
import { SignatureModal } from '../components/SignatureModal';
import { StageHistoryDrawer } from '../components/StageHistoryDrawer';
import type { WorkflowStageCode } from '../schemas/needRequestSchemas';
import {
  canUserActOnDossier,
  DOCUMENT_TYPE_OPTIONS,
  formatFileSize,
  formatRial,
  getJalaliIntervalInfo,
  getStageMeta,
  getStepVisualState,
  ITEM_UNIT_OPTIONS,
  PURCHASE_TYPE_LABELS,
  rialToPersianWords,
  STAGE_MAP,
  toFaDigits,
  WORKFLOW_STAGES,
} from '../utils/needRequestFormatters';

export function NeedRequestDecisionPage() {
  const { id = '' } = useParams();
  const { t } = useTranslation('common');
  const { message } = App.useApp();
  const navigate = useNavigate();

  const [expertNote, setExpertNote] = useState('');
  const [signOpen, setSignOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [historyStage, setHistoryStage] = useState<WorkflowStageCode | null>(null);

  const sessionQuery = useQuery(sessionQueryOptions);
  const detailQuery = useQuery(needRequestDetailQueryOptions(id));
  const decisionMutation = useSubmitStageDecisionMutation(id);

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

  const activeSubmission = historyStage
    ? ([...dossier.submissions].reverse().find((s) => s.stage === historyStage) ?? null)
    : null;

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

  const handleDownloadAttachment = (fileName: string, docType: string) => {
    const blob = new Blob([`سامانه سکان\nنام فایل: ${fileName}\nنوع مدرک: ${docType}`], {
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

  const summaryTabContent = (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      <div className="rounded-lg border border-border-base bg-bg-subtle px-3 py-2">
        <span className="mb-0.5 block text-[11px] font-semibold text-text-secondary">
          یگان متقاضی
        </span>
        <span className="text-xs font-semibold text-text-primary">{dossier.applicantUnitId}</span>
      </div>
      <div className="rounded-lg border border-border-base bg-bg-subtle px-3 py-2">
        <span className="mb-0.5 block text-[11px] font-semibold text-text-secondary">
          حوزه / محور درخواست
        </span>
        <span className="text-xs font-semibold text-text-primary">{dossier.requestDomainId}</span>
      </div>
      <div className="rounded-lg border border-border-base bg-bg-subtle px-3 py-2">
        <span className="mb-0.5 block text-[11px] font-semibold text-text-secondary">
          زمان مورد نیاز
        </span>
        <span className="text-xs font-semibold text-text-primary">
          <span dir="ltr">{dossier.requiredDate}</span> ({interval.text})
        </span>
      </div>
      <div className="rounded-lg border border-border-base bg-bg-subtle px-3 py-2">
        <span className="mb-0.5 block text-[11px] font-semibold text-text-secondary">
          {t('needRequests.purchaseTypeLabel')}
        </span>
        <span className="text-xs font-semibold text-text-primary">
          {PURCHASE_TYPE_LABELS[dossier.purchaseType]}
        </span>
      </div>
      <div className="rounded-lg border border-border-base bg-bg-subtle px-3 py-2 sm:col-span-2">
        <span className="mb-0.5 block text-[11px] font-semibold text-text-secondary">
          محل دقیق بهره‌برداری و یگان استفاده‌کننده
        </span>
        <span className="text-xs font-semibold text-text-primary">
          {dossier.targetUtilizationLocation}
        </span>
      </div>
      <div className="rounded-lg border border-border-base bg-bg-subtle px-3 py-2 sm:col-span-2">
        <span className="mb-0.5 block text-[11px] font-semibold text-text-secondary">
          برآورد اولیه کل هزینه (ریال)
        </span>
        <span className="text-xs font-semibold tabular-nums text-text-primary">
          {dossier.estimatedCostRial > 0
            ? `${formatRial(dossier.estimatedCostRial)} ریال (${rialToPersianWords(dossier.estimatedCostRial)})`
            : 'تعیین نشده'}
        </span>
      </div>
      <div className="rounded-lg border border-border-base bg-bg-subtle px-3 py-2 sm:col-span-2">
        <span className="mb-0.5 block text-[11px] font-semibold text-text-secondary">
          شرح و مشخصات اولیه
        </span>
        <span className="text-xs font-medium text-text-primary">{dossier.initialDescription}</span>
      </div>
      <div className="rounded-lg border border-border-base bg-bg-subtle px-3 py-2 sm:col-span-2">
        <span className="mb-0.5 block text-[11px] font-semibold text-text-secondary">
          علت و ضرورت درخواست
        </span>
        <span className="text-xs font-medium text-text-primary">{dossier.necessity}</span>
      </div>
    </div>
  );

  const itemsTabContent = (
    <div className="space-y-2.5">
      {dossier.items.map((item, idx) => (
        <div
          key={item.id ?? idx}
          className="rounded-lg border border-border-base bg-bg-subtle p-3 text-xs"
        >
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="font-bold text-text-primary">
              {toFaDigits(idx + 1)}. {item.name}
            </span>
            <Tag color="blue">
              {toFaDigits(item.quantity)} {unitLabel(item.unit)}
            </Tag>
          </div>
          <div className="flex flex-wrap gap-3 text-[11px] text-text-secondary">
            {item.model ? (
              <span>
                مدل: <span dir="ltr">{item.model}</span>
              </span>
            ) : null}
            {item.partNumber ? (
              <span>
                پارت‌نامبر: <span dir="ltr">{item.partNumber}</span>
              </span>
            ) : null}
            {item.unitPriceRial ? (
              <span className="font-semibold text-brand tabular-nums">
                قیمت واحد: {formatRial(item.unitPriceRial)} ریال
              </span>
            ) : null}
          </div>
          {item.specifications ? (
            <div className="mt-1 text-[11px] text-text-secondary">{item.specifications}</div>
          ) : null}
        </div>
      ))}
    </div>
  );

  const docsTabContent =
    dossier.attachments.length > 0 ? (
      <div className="space-y-2">
        {dossier.attachments.map((att) => (
          <div
            key={att.fileId}
            className="flex items-center justify-between gap-2 rounded-lg border border-border-base bg-bg-subtle px-3 py-2"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-md bg-bg-hover text-[10px] font-extrabold text-brand">
                {(att.fileName.split('.').pop() ?? 'FILE').toUpperCase().slice(0, 4)}
              </span>
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold">{att.fileName}</div>
                <div className="text-[11px] text-text-secondary">
                  {docTypeLabel(att.documentType)} · {formatFileSize(att.fileSizeBytes)} · v
                  {toFaDigits(att.version)}
                </div>
              </div>
            </div>
            <Button
              size="small"
              icon={<DownloadOutlined />}
              onClick={() => handleDownloadAttachment(att.fileName, att.documentType)}
            >
              {t('needRequests.downloadFile')}
            </Button>
          </div>
        ))}
      </div>
    ) : (
      <EmptyState />
    );

  const historyTabContent = (
    <div className="space-y-2.5 border-s-2 border-border-base ps-4">
      {dossier.submissions.map((sub) => (
        <button
          key={sub.id}
          type="button"
          onClick={() => setHistoryStage(sub.stage)}
          className="relative block w-full rounded-lg border border-border-base bg-bg-subtle p-2.5 text-start hover:border-brand"
        >
          <span
            className={`absolute -start-[23px] top-3.5 size-2.5 rounded-full border-2 border-bg-surface ${
              sub.decision === 'RETURN'
                ? 'bg-warning'
                : sub.decision === 'REJECT'
                  ? 'bg-danger'
                  : 'bg-brand'
            }`}
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-text-primary">
              {STAGE_MAP[sub.stage]?.title ?? sub.stage}
            </span>
            <Tag>{sub.decision}</Tag>
          </div>
          <div className="mt-0.5 text-[11px] text-text-secondary">
            {sub.actor.fullName} · {sub.signedAt}
          </div>
        </button>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="small"
              type="text"
              icon={<CopyOutlined />}
              onClick={handleCopyCode}
              className="rounded-md bg-bg-hover px-2 font-mono text-xs font-bold text-brand"
            >
              <span dir="ltr">{dossier.trackingCode}</span>
            </Button>
            <Tag color={dossier.reviewDeadline.isOverdue ? 'error' : 'success'}>
              مهلت رسیدگی: {dossier.reviewDeadline.label}
            </Tag>
            {dossier.status === 'RETURNED' ? (
              <Tag color="warning">{t('needRequests.returnedDossierTag')}</Tag>
            ) : null}
          </div>
          <Typography.Title level={4} className="m-0">
            {dossier.title}
          </Typography.Title>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button icon={<PrinterOutlined />} onClick={() => setPrintOpen(true)}>
            {t('needRequests.printA4')}
          </Button>
          <Button onClick={() => void navigate('/')}>{t('needRequests.backToCartable')}</Button>
        </div>
      </div>

      {/* 9-Stage Horizontal Stepper */}
      <Card variant="outlined" size="small">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
          <span>{t('needRequests.stepperCaption')}</span>
          <span>{t('needRequests.stepperHint')}</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 overflow-x-auto pb-1 sm:grid-cols-3 lg:grid-cols-9">
          {WORKFLOW_STAGES.map((stage) => {
            const vis = getStepVisualState(dossier, stage);
            const nodeStyle =
              vis.status === 'done'
                ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/40'
                : vis.status === 'active'
                  ? 'border-brand bg-bg-hover shadow-[0_0_0_3px_rgba(29,78,216,0.14)]'
                  : vis.status === 'returned'
                    ? 'border-warning bg-amber-50/80 dark:bg-amber-950/40'
                    : vis.status === 'skipped'
                      ? 'border-dashed border-border-base opacity-65'
                      : 'border-border-base bg-bg-subtle';

            const dotStyle =
              vis.status === 'done'
                ? 'bg-success text-white'
                : vis.status === 'active'
                  ? 'bg-brand text-white'
                  : vis.status === 'returned'
                    ? 'bg-warning text-white'
                    : 'bg-border-base text-text-secondary';

            return (
              <button
                key={stage.code}
                type="button"
                disabled={!vis.clickable}
                onClick={() => vis.clickable && setHistoryStage(stage.code)}
                className={`flex flex-col gap-1 rounded-[9px] border-[1.5px] p-2 text-start transition-transform ${nodeStyle} ${
                  vis.clickable
                    ? 'cursor-pointer hover:-translate-y-0.5 hover:border-brand'
                    : 'cursor-default'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`grid size-[22px] place-items-center rounded-full text-[11px] font-extrabold ${dotStyle}`}
                  >
                    {vis.status === 'done' ? <CheckOutlined /> : toFaDigits(stage.num)}
                  </span>
                  {vis.rev > 0 ? (
                    <span className="rounded border border-border-base bg-bg-surface px-1 text-[10px] font-bold">
                      v{toFaDigits(vis.rev)}
                    </span>
                  ) : null}
                </div>
                <div className="text-[11.5px] font-bold leading-snug text-text-primary">
                  {stage.short}
                </div>
                <div className="truncate text-[10.5px] text-text-secondary">{stage.roleLabel}</div>
                {vis.clickable ? (
                  <div className="text-[10px] font-semibold text-brand">
                    {t('needRequests.viewHistoryHint')}
                  </div>
                ) : null}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Split Layout */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        <Card variant="outlined" className="lg:sticky lg:top-20 lg:col-span-5">
          <Tabs
            size="small"
            items={[
              {
                key: 'summary',
                label: t('needRequests.dossierSummary'),
                children: summaryTabContent,
              },
              {
                key: 'items',
                label: `اقلام (${toFaDigits(dossier.items.length)})`,
                children: itemsTabContent,
              },
              {
                key: 'docs',
                label: `مدارک (${toFaDigits(dossier.attachments.length)})`,
                children: docsTabContent,
              },
              {
                key: 'history',
                label: `سوابق (${toFaDigits(dossier.submissions.length)})`,
                children: historyTabContent,
              },
            ]}
          />
        </Card>

        <Card
          variant="outlined"
          className="lg:col-span-7"
          title={`${t('needRequests.currentStageLabel')}: ${stageMeta.title}`}
          extra={
            <Tag color={perm.allowed ? 'blue' : 'default'}>
              {perm.allowed ? t('needRequests.yourTurn') : t('needRequests.readOnly')}
            </Tag>
          }
        >
          {perm.allowed ? (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-text-primary">
                  {t('needRequests.expertNoteLabel')}
                </label>
                <Input.TextArea
                  rows={4}
                  value={expertNote}
                  onChange={(e) => setExpertNote(e.target.value)}
                  placeholder={t('needRequests.expertNotePlaceholder')}
                />
              </div>

              <div className="flex justify-end">
                <Button
                  type="primary"
                  icon={<SafetyCertificateOutlined />}
                  onClick={() => setSignOpen(true)}
                >
                  {t('needRequests.approveAndAdvance')}
                </Button>
              </div>
            </div>
          ) : (
            <Alert type="warning" showIcon icon={<LockOutlined />} title={perm.reason} />
          )}
        </Card>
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
        onClose={() => setHistoryStage(null)}
      />

      <PrintPreviewModal open={printOpen} dossier={dossier} onClose={() => setPrintOpen(false)} />
    </div>
  );
}
