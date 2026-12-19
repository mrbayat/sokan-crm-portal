import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  CheckOutlined,
  CloseOutlined,
  CloudUploadOutlined,
  CopyOutlined,
  DeleteOutlined,
  DownloadOutlined,
  FileTextOutlined,
  HomeOutlined,
  LockOutlined,
  PaperClipOutlined,
  PlusOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  App,
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Select,
  Tag,
  Typography,
  Upload,
} from 'antd';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { sessionQueryOptions } from '@/features/auth';
import { JalaliDatePicker } from '@/shared/components/JalaliDatePicker';
import { NumericInput } from '@/shared/components/NumericInput';
import { dayjs } from '@/shared/utils/date';
import { isHttpError } from '@/shared/api/problemDetails';
import {
  needRequestDetailQueryOptions,
  needRequestLookupsQueryOptions,
  needRequestsListQueryOptions,
  useCreateNeedRequestMutation,
  useResubmitNeedRequestMutation,
  useSaveNeedRequestDraftMutation,
  useSubmitDraftNeedRequestMutation,
} from '../api/needRequestApi';
import { SignatureModal } from '../components/SignatureModal';
import { DEFAULT_REQUEST_DOMAIN_ID } from '../data/requestDomains';
import {
  coerceSupplierTypeForPurchase,
  createNeedRequestSchema,
  itemQuantityError,
  saveNeedRequestDraftSchema,
  type ApprovalAuthorityLevel,
  type CreateNeedRequestInput,
  type DomesticSupplierType,
  type ItemUnit,
  type NeedDocumentType,
  type NeedRequestAttachment,
  type NeedRequestDossier,
  type PurchaseType,
  type SaveNeedRequestDraftInput,
} from '../schemas/needRequestSchemas';
import {
  APPROVAL_AUTHORITY_LEVEL_LABELS,
  APPROVAL_AUTHORITY_LEVEL_OPTIONS,
  buildCostEstimateView,
  coerceQuantityForUnit,
  computeItemsHybridCost,
  DISCOVERY_CHANNEL_OPTIONS,
  DOCUMENT_TYPE_OPTIONS,
  formatFileSize,
  formatScaledAmount,
  getJalaliIntervalInfo,
  getStageMeta,
  ITEM_UNIT_OPTIONS,
  parseJalaliDateString,
  previewTrackingCode,
  quantityFieldConstraints,
  rialToPersianWords,
  supplierTypeOptionsForPurchase,
  toFaDigits,
} from '../utils/needRequestFormatters';

interface AttachmentDraft extends NeedRequestAttachment {
  fileObj?: File | undefined;
}

interface WizardItemDraft {
  id?: string | undefined;
  name?: string | undefined;
  model?: string | null | undefined;
  partNumber?: string | null | undefined;
  quantity?: number | null | undefined;
  unit?: ItemUnit | undefined;
  unitPriceRial?: number | null | undefined;
  unitPriceUsd?: number | null | undefined;
  specifications?: string | null | undefined;
}

interface WizardFormValues {
  title: string;
  applicantUnitId: string;
  requestDomainId: string;
  urgency: 'URGENT' | 'IMPORTANT' | 'NORMAL';
  purchaseType: PurchaseType;
  domesticSupplierType: DomesticSupplierType;
  discoveryChannel: 'INDUSTRY' | 'KNOWLEDGE_BASED' | 'EXHIBITION' | 'EXPERT_REVIEW' | 'OTHER';
  requiredDate: string;
  targetUtilizationLocation: string[];
  initialDescription: string;
  discoveryNotes?: string | undefined;
  necessity: string;
  items: WizardItemDraft[];
  approvalAuthorityLevel?: ApprovalAuthorityLevel | undefined;
}

function blankItem(): WizardItemDraft {
  return {
    name: '',
    model: '',
    partNumber: '',
    quantity: 1,
    unit: 'DEVICE',
    unitPriceRial: undefined,
    unitPriceUsd: undefined,
  };
}

function splitLocations(value: string | null | undefined): string[] {
  return (value ?? '')
    .split('،')
    .map((part) => part.trim())
    .filter(Boolean);
}

function wizardItemsFromDossier(dossier: NeedRequestDossier): WizardItemDraft[] {
  const source = dossier.draftPayload?.items?.length ? dossier.draftPayload.items : dossier.items;
  if (source.length === 0) return [blankItem()];
  return source.map((item) => ({
    ...(item.id ? { id: item.id } : {}),
    name: item.name ?? '',
    model: item.model ?? '',
    partNumber: item.partNumber ?? '',
    quantity: item.quantity ?? 1,
    unit: item.unit ?? 'DEVICE',
    unitPriceRial: item.unitPriceRial ?? undefined,
    unitPriceUsd: item.unitPriceUsd ?? undefined,
    specifications: item.specifications ?? null,
  }));
}

function jalaliYmdToIso(ymd: string): string | null {
  const p = parseJalaliDateString(ymd);
  if (!p) return null;
  return dayjs()
    .calendar('jalali')
    .year(p.y)
    .month(p.m - 1)
    .date(p.d)
    .startOf('day')
    .toISOString();
}

function isoToJalaliYmd(iso: string | null): string {
  if (!iso) return '';
  const d = dayjs(iso).calendar('jalali');
  return `${d.year()}-${String(d.month() + 1).padStart(2, '0')}-${String(d.date()).padStart(2, '0')}`;
}

export function CreateNeedRequestPage() {
  const { t } = useTranslation('common');
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const resubmitId = searchParams.get('resubmit') ?? '';
  const draftId = searchParams.get('draft') ?? '';
  const [form] = Form.useForm<WizardFormValues>();

  const [step, setStep] = useState(0);
  const [attachments, setAttachments] = useState<AttachmentDraft[]>([]);
  const [attachmentsSourceId, setAttachmentsSourceId] = useState<string | null>(null);
  const [signModalOpen, setSignModalOpen] = useState(false);

  const sessionQuery = useQuery(sessionQueryOptions);
  const user = sessionQuery.data ?? null;
  const profileUnit = user?.organizationUnit?.trim() ?? '';
  const lookupsQuery = useQuery(needRequestLookupsQueryOptions);
  const listQuery = useQuery(needRequestsListQueryOptions);
  const resubmitQuery = useQuery(needRequestDetailQueryOptions(resubmitId));
  const draftQuery = useQuery(needRequestDetailQueryOptions(draftId));
  const createMutation = useCreateNeedRequestMutation();
  const resubmitMutation = useResubmitNeedRequestMutation(resubmitId);
  const draftMutation = useSaveNeedRequestDraftMutation();
  const submitDraftMutation = useSubmitDraftNeedRequestMutation(draftId);

  const returnedDossier =
    resubmitId &&
    resubmitQuery.data?.status === 'RETURNED' &&
    resubmitQuery.data.currentStage === 'NEED_REGISTRATION'
      ? resubmitQuery.data
      : null;
  const draftDossier =
    draftId &&
    draftQuery.data?.status === 'DRAFT' &&
    draftQuery.data.createdByUserId === user?.userId
      ? draftQuery.data
      : null;
  const editingDossier = returnedDossier ?? draftDossier;
  const editingSourceId = editingDossier?.id ?? null;
  if (editingSourceId !== attachmentsSourceId) {
    setAttachmentsSourceId(editingSourceId);
    const sourceAttachments = !editingDossier
      ? []
      : editingDossier.draftPayload
        ? editingDossier.draftPayload.attachments
        : editingDossier.attachments;
    setAttachments(
      sourceAttachments.map((att) => ({
        ...att,
        stageCode: 'NEED_REGISTRATION' as const,
      })),
    );
  }

  const lockedApplicantUnit =
    profileUnit || returnedDossier?.applicantUnitId || draftDossier?.applicantUnitId || '';

  const formInitialValues = useMemo((): WizardFormValues => {
    if (returnedDossier) {
      return {
        title: returnedDossier.title,
        applicantUnitId: lockedApplicantUnit,
        requestDomainId: returnedDossier.requestDomainId,
        urgency: returnedDossier.urgency,
        purchaseType: returnedDossier.purchaseType,
        domesticSupplierType: coerceSupplierTypeForPurchase(
          returnedDossier.purchaseType,
          returnedDossier.domesticSupplierType,
        ),
        discoveryChannel: returnedDossier.discoveryChannel,
        requiredDate: returnedDossier.requiredDate,
        targetUtilizationLocation: splitLocations(returnedDossier.targetUtilizationLocation),
        initialDescription: returnedDossier.initialDescription,
        discoveryNotes: returnedDossier.discoveryNotes ?? undefined,
        necessity: returnedDossier.necessity,
        approvalAuthorityLevel: returnedDossier.approvalAuthorityLevel ?? undefined,
        items: wizardItemsFromDossier(returnedDossier),
      };
    }
    if (draftDossier) {
      const payload = draftDossier.draftPayload;
      const purchaseType = payload?.purchaseType ?? 'DOMESTIC';
      return {
        title: payload?.title ?? '',
        applicantUnitId: lockedApplicantUnit,
        requestDomainId: payload?.requestDomainId || DEFAULT_REQUEST_DOMAIN_ID,
        urgency: payload?.urgency ?? 'URGENT',
        purchaseType,
        domesticSupplierType: coerceSupplierTypeForPurchase(
          purchaseType,
          payload?.domesticSupplierType,
        ),
        discoveryChannel: payload?.discoveryChannel ?? 'KNOWLEDGE_BASED',
        requiredDate: payload?.requiredDate || '1406-03-01',
        targetUtilizationLocation: splitLocations(payload?.targetUtilizationLocation),
        initialDescription: payload?.initialDescription ?? '',
        discoveryNotes: payload?.discoveryNotes ?? undefined,
        necessity: payload?.necessity ?? '',
        approvalAuthorityLevel: payload?.approvalAuthorityLevel ?? undefined,
        items: wizardItemsFromDossier(draftDossier),
      };
    }
    return {
      title: '',
      applicantUnitId: lockedApplicantUnit,
      requestDomainId: DEFAULT_REQUEST_DOMAIN_ID,
      urgency: 'URGENT',
      purchaseType: 'DOMESTIC',
      domesticSupplierType: 'INDUSTRY',
      discoveryChannel: 'KNOWLEDGE_BASED',
      requiredDate: '1406-03-01',
      targetUtilizationLocation: [],
      initialDescription: '',
      discoveryNotes: undefined,
      necessity: '',
      approvalAuthorityLevel: undefined,
      items: [blankItem()],
    };
  }, [draftDossier, lockedApplicantUnit, returnedDossier]);

  const hydratedDossierId = useRef<string | null>(null);
  useEffect(() => {
    const dossierId = returnedDossier?.id ?? draftDossier?.id;
    if (!dossierId || hydratedDossierId.current === dossierId) return;
    form.setFieldsValue(formInitialValues);
    hydratedDossierId.current = dossierId;
  }, [draftDossier?.id, form, formInitialValues, returnedDossier?.id]);

  useEffect(() => {
    if (!lockedApplicantUnit) return;
    form.setFieldValue('applicantUnitId', lockedApplicantUnit);
  }, [form, lockedApplicantUnit]);

  const lookups = lookupsQuery.data;

  const watchedValues = Form.useWatch([], form);
  const rawItemsWatch = Form.useWatch('items', form);
  const itemsWatch = useMemo(() => rawItemsWatch ?? [], [rawItemsWatch]);
  const requiredDateWatch = Form.useWatch('requiredDate', form) ?? '1406-03-01';
  const approvalAuthorityWatch = Form.useWatch('approvalAuthorityLevel', form);

  const costInfo = useMemo(() => computeItemsHybridCost(itemsWatch, 0), [itemsWatch]);
  const totalCostUsd = useMemo(
    () =>
      itemsWatch.reduce(
        (sum, item) => sum + Number(item?.quantity || 0) * Number(item?.unitPriceUsd || 0),
        0,
      ),
    [itemsWatch],
  );

  const dateInterval = useMemo(() => getJalaliIntervalInfo(requiredDateWatch), [requiredDateWatch]);

  const purchaseTypeWatch: PurchaseType = watchedValues?.purchaseType ?? 'DOMESTIC';
  const nextSeq = (listQuery.data?.length ?? 5) + 1;
  const estimateView = buildCostEstimateView(costInfo.totalCostRial, totalCostUsd);
  const trackingPreview = previewTrackingCode({
    persistedCode: returnedDossier?.trackingCode ?? draftDossier?.trackingCode,
    purchaseType: purchaseTypeWatch,
    domesticSupplierType: coerceSupplierTypeForPurchase(
      purchaseTypeWatch,
      watchedValues?.domesticSupplierType,
    ),
    requestDomainId: watchedValues?.requestDomainId ?? DEFAULT_REQUEST_DOMAIN_ID,
    seqNumber: nextSeq,
  });

  const handleDownloadAttachment = (att: AttachmentDraft) => {
    const blob =
      att.fileObj ??
      new Blob([`سامانه سُکان\nنام فایل: ${att.fileName}\nنوع مدرک: ${att.documentType}`], {
        type: 'application/octet-stream',
      });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = att.fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    message.info(`دریافت فایل «${att.fileName}» آغاز شد.`);
  };

  const handleAddMockFile = () => {
    setAttachments((prev) => [
      ...prev,
      {
        fileId: `att-${Date.now()}-${prev.length + 1}`,
        fileName: `پیوست_نمونه_${toFaDigits(prev.length + 1)}.pdf`,
        documentType: 'TECHNICAL_ANNEX',
        fileSizeBytes: 1_240_000,
        mimeType: 'application/pdf',
        stageCode: 'NEED_REGISTRATION',
        version: 1,
      },
    ]);
  };

  const handleNextStep = async () => {
    if (step === 0) {
      if (!lockedApplicantUnit) {
        form.setFields([{ name: 'applicantUnitId', errors: [t('validation.required')] }]);
        return;
      }
      try {
        await form.validateFields([
          'title',
          'applicantUnitId',
          'requestDomainId',
          'urgency',
          'purchaseType',
          'domesticSupplierType',
          'discoveryChannel',
          'requiredDate',
          'targetUtilizationLocation',
          'initialDescription',
          'necessity',
        ]);
      } catch {
        return;
      }
      if (!dateInterval.valid || dateInterval.isPast) {
        message.error(dateInterval.text);
        return;
      }
    }
    if (step === 1) {
      try {
        await form.validateFields(['items', 'approvalAuthorityLevel']);
      } catch {
        return;
      }
    }
    setStep((s) => Math.min(3, s + 1));
  };

  const readDraftBody = (): SaveNeedRequestDraftInput => {
    const draftValues = form.getFieldsValue(true) as WizardFormValues;
    const joinedLocation = Array.isArray(draftValues.targetUtilizationLocation)
      ? draftValues.targetUtilizationLocation
          .map((loc: string) => String(loc).trim())
          .filter(Boolean)
          .join('، ')
      : String(draftValues.targetUtilizationLocation ?? '').trim();
    return {
      title: draftValues.title ?? '',
      ...(lockedApplicantUnit ? { applicantUnitId: lockedApplicantUnit } : {}),
      ...(draftValues.requestDomainId ? { requestDomainId: draftValues.requestDomainId } : {}),
      ...(draftValues.urgency ? { urgency: draftValues.urgency } : {}),
      ...(draftValues.purchaseType ? { purchaseType: draftValues.purchaseType } : {}),
      ...(draftValues.domesticSupplierType
        ? { domesticSupplierType: draftValues.domesticSupplierType }
        : {}),
      ...(draftValues.discoveryChannel ? { discoveryChannel: draftValues.discoveryChannel } : {}),
      ...(draftValues.requiredDate ? { requiredDate: draftValues.requiredDate } : {}),
      ...(joinedLocation ? { targetUtilizationLocation: joinedLocation } : {}),
      initialDescription: draftValues.initialDescription ?? '',
      discoveryNotes: draftValues.discoveryNotes || null,
      necessity: draftValues.necessity ?? '',
      estimatedCostRial: Math.round(costInfo.totalCostRial),
      ...(draftValues.approvalAuthorityLevel
        ? { approvalAuthorityLevel: draftValues.approvalAuthorityLevel }
        : {}),
      items: (draftValues.items ?? []).map((item) => ({
        ...(item.id ? { id: item.id } : {}),
        name: item.name ?? '',
        model: item.model || null,
        partNumber: item.partNumber || null,
        ...(item.quantity != null && Number.isFinite(Number(item.quantity))
          ? { quantity: Number(item.quantity) }
          : {}),
        ...(item.unit ? { unit: item.unit } : {}),
        unitPriceRial: item.unitPriceRial != null ? Number(item.unitPriceRial) : null,
        unitPriceUsd: item.unitPriceUsd != null ? Number(item.unitPriceUsd) : null,
        specifications: item.specifications || null,
      })),
      attachments: attachments.map((att) => ({
        fileId: att.fileId,
        fileName: att.fileName,
        documentType: att.documentType,
        fileSizeBytes: att.fileSizeBytes,
        mimeType: att.mimeType,
        stageCode: att.stageCode,
        version: att.version,
      })),
    };
  };

  const handleSaveDraft = async () => {
    const parsed = saveNeedRequestDraftSchema.safeParse(readDraftBody());
    if (!parsed.success) {
      message.error(t(parsed.error.issues[0]?.message ?? 'validation.invalid'));
      return;
    }
    try {
      const saved = await draftMutation.mutateAsync({
        ...(draftDossier ? { id: draftDossier.id } : {}),
        body: parsed.data,
      });
      message.success(t('needRequests.draftSaved'));
      if (!draftDossier) {
        void navigate(`/need-requests/new?draft=${saved.id}`, { replace: true });
      }
    } catch (error) {
      message.error(isHttpError(error) ? error.message : t('errors.network'));
    }
  };

  const handleConfirmSubmit = async () => {
    const values = form.getFieldsValue(true) as WizardFormValues;
    if (!lockedApplicantUnit) {
      form.setFields([{ name: 'applicantUnitId', errors: [t('validation.required')] }]);
      message.error(t('validation.required'));
      setSignModalOpen(false);
      setStep(0);
      return;
    }
    if (!dateInterval.valid || dateInterval.isPast) {
      message.error(dateInterval.text);
      setSignModalOpen(false);
      setStep(0);
      return;
    }

    const payload: CreateNeedRequestInput = {
      title: values.title,
      applicantUnitId: lockedApplicantUnit,
      requestDomainId: values.requestDomainId,
      urgency: values.urgency,
      purchaseType: values.purchaseType,
      domesticSupplierType: values.domesticSupplierType,
      discoveryChannel: values.discoveryChannel,
      requiredDate: values.requiredDate,
      targetUtilizationLocation: Array.isArray(values.targetUtilizationLocation)
        ? values.targetUtilizationLocation
            .map((loc: string) => String(loc).trim())
            .filter(Boolean)
            .join('، ')
        : String(values.targetUtilizationLocation ?? '').trim(),
      initialDescription: values.initialDescription,
      discoveryNotes: values.discoveryNotes || null,
      necessity: values.necessity,
      estimatedCostRial: costInfo.totalCostRial,
      approvalAuthorityLevel: values.approvalAuthorityLevel!,
      items: (values.items ?? []).map((item, idx: number) => ({
        name: item.name ?? '',
        model: item.model || null,
        partNumber: item.partNumber || null,
        sortOrder: idx + 1,
        quantity: Number(item.quantity || 1),
        unit: item.unit ?? 'DEVICE',
        unitPriceRial: item.unitPriceRial != null ? Number(item.unitPriceRial) : null,
        unitPriceUsd: item.unitPriceUsd != null ? Number(item.unitPriceUsd) : null,
        specifications: item.specifications || null,
      })),
      attachments: attachments.map((att) => ({
        fileId: att.fileId,
        fileName: att.fileName,
        documentType: att.documentType,
        fileSizeBytes: att.fileSizeBytes,
        mimeType: att.mimeType,
        stageCode: att.stageCode,
        version: att.version,
      })),
    };

    const parsed = createNeedRequestSchema.safeParse(payload);
    if (!parsed.success) {
      message.error(t('validation.invalid'));
      setSignModalOpen(false);
      return;
    }

    if (draftDossier) {
      const updated = await submitDraftMutation.mutateAsync(parsed.data);
      setSignModalOpen(false);
      message.success(`درخواست ${updated.trackingCode} با امضای الکترونیکی ثبت شد.`);
      void navigate(`/need-requests/${updated.id}`);
      return;
    }

    if (returnedDossier) {
      const updated = await resubmitMutation.mutateAsync({
        ...parsed.data,
        lockVersion: returnedDossier.lockVersion,
      });
      setSignModalOpen(false);
      message.success(
        t('phase1.common.submitSuccess', { stage: getStageMeta(updated.currentStage).title }),
      );
      void navigate(`/need-requests/${updated.id}`);
      return;
    }

    const created = await createMutation.mutateAsync(parsed.data);
    setSignModalOpen(false);
    message.success(`درخواست ${created.trackingCode} با امضای الکترونیکی ثبت شد.`);
    void navigate(`/need-requests/${created.id}`);
  };

  const stepsItems = [
    { title: 'شناسنامه و ضرورت', description: 'اطلاعات اولیه و نیاز مأموریتی' },
    { title: 'ریز اقلام و برآورد', description: 'اقلام و برآورد هیبریدی هزینه' },
    { title: 'مدارک اولیه (اختیاری)', description: 'درگ‌ودراپ و دسته‌بندی اسناد' },
    { title: 'مرور و امضای نهایی', description: 'کنترل نهایی و ارسال به عملیات' },
  ];

  const supplierTypeOptions = lookups?.supplierTypes
    ? lookups.supplierTypes
        .filter(
          (item) =>
            item.purchaseType === (purchaseTypeWatch === 'DOMESTIC' ? 'domestic' : 'foreign'),
        )
        .map((item) => ({ value: item.id, label: item.label }))
    : supplierTypeOptionsForPurchase(purchaseTypeWatch);

  const discoveryChannelOptions = lookups?.identificationSources
    ? lookups.identificationSources.map((item) => ({ value: item.id, label: item.label }))
    : DISCOVERY_CHANNEL_OPTIONS;

  const approvalLevelOptions = lookups?.approvalLevels
    ? lookups.approvalLevels.map((item) => ({ value: item.id, label: item.label }))
    : APPROVAL_AUTHORITY_LEVEL_OPTIONS;

  const approvalLevelLabel = approvalAuthorityWatch
    ? (lookups?.approvalLevels?.find((item) => item.id === approvalAuthorityWatch)?.label ??
      APPROVAL_AUTHORITY_LEVEL_LABELS[approvalAuthorityWatch] ??
      approvalAuthorityWatch)
    : '—';
  const getExtClass = (fileName: string) => {
    const ext = (fileName.split('.').pop() ?? '').toLowerCase();
    if (ext === 'pdf') return 'sokan-fx--pdf';
    if (ext === 'xls' || ext === 'xlsx') return 'sokan-fx--xls';
    if (ext === 'doc' || ext === 'docx') return 'sokan-fx--doc';
    if (ext === 'png' || ext === 'jpg' || ext === 'jpeg') return 'sokan-fx--img';
    return '';
  };

  return (
    <div className="space-y-5">
      <header className="sokan-band-head flex flex-wrap items-center justify-between gap-4 py-1">
        <div className="sokan-band-crumbs flex items-center gap-1.5 text-[12.5px]">
          <HomeOutlined className="text-[13px]" aria-hidden />
          <span>{t('app.name')}</span>
          <span>/</span>
          <span>{t('nav.createNeedShort')}</span>
        </div>

        <button
          type="button"
          onClick={() => void navigate('/')}
          className="sokan-btn-band-ghost inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[12px] px-4 text-[13.5px] font-medium transition-colors"
        >
          <CloseOutlined aria-hidden />
          <span>{t('wizard.cancel')}</span>
        </button>
      </header>

      <div className="sokan-wiz-grid">
        <aside className="sokan-card lg:sticky lg:top-[88px]">
          <ol className="sokan-wsteps">
            {stepsItems.map((s, idx) => {
              const isActive = idx === step;
              const isDone = idx < step;
              const cls = isDone ? 'd' : isActive ? 'c' : 'u';
              return (
                <li key={s.title} className={cls}>
                  <button
                    type="button"
                    disabled={idx > step}
                    aria-current={isActive ? 'step' : undefined}
                    onClick={() => idx <= step && setStep(idx)}
                  >
                    <span className="wn">{isDone ? <CheckOutlined /> : toFaDigits(idx + 1)}</span>
                    <span className="min-w-0">
                      <b className="block truncate text-[14px] font-medium">{s.title}</b>
                      <small className="ws-sub block truncate text-[12px]">{s.description}</small>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="px-[18px] pb-[18px]">
            <div className="my-2 h-px bg-border-subtle" />
            <small className="block text-[12px] text-text-muted">{t('wizard.progress')}</small>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-chip">
              <div
                className="h-full rounded-full bg-text-primary transition-all duration-200"
                style={{ width: `${(step / 3) * 100}%` }}
              />
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <Form<WizardFormValues>
            key={returnedDossier?.id ?? draftDossier?.id ?? 'create'}
            form={form}
            layout="vertical"
            initialValues={formInitialValues}
            onValuesChange={(changed) => {
              if (changed.purchaseType === undefined) return;
              const aligned = coerceSupplierTypeForPurchase(
                changed.purchaseType,
                form.getFieldValue('domesticSupplierType'),
              );
              if (aligned !== form.getFieldValue('domesticSupplierType')) {
                form.setFieldValue('domesticSupplierType', aligned);
              }
            }}
          >
            <section className="sokan-card overflow-hidden">
              <div className="sokan-card-header">
                <h2 className="m-0 flex items-center gap-2.5 text-[15.5px] font-semibold text-text-primary">
                  <span className="sokan-icon-tile bg-brand text-on-primary" aria-hidden>
                    <FileTextOutlined />
                  </span>
                  <span>{stepsItems[step]?.title}</span>
                </h2>
                <small className="text-[12.5px] text-text-muted">
                  {t('needRequests.stepOf', { current: toFaDigits(step + 1) })}
                </small>
              </div>
              <div className="sokan-card-body p-5 sm:p-6">
                {/* STEP 1 */}
                <div className={step === 0 ? 'grid grid-cols-1 gap-x-4 md:grid-cols-2' : 'hidden'}>
                  <Form.Item
                    name="title"
                    label="عنوان محصول / سامانه / تجهیز مورد درخواست"
                    className="md:col-span-2"
                    rules={[
                      { required: true, message: t('validation.required') },
                      { min: 3, message: t('validation.titleMin') },
                    ]}
                  >
                    <Input placeholder={t('needRequests.titlePlaceholder')} maxLength={300} />
                  </Form.Item>

                  <Form.Item
                    name="applicantUnitId"
                    label="یگان متقاضی"
                    rules={[{ required: true, message: t('validation.required') }]}
                  >
                    <Input disabled />
                  </Form.Item>

                  <Form.Item
                    name="requestDomainId"
                    label="حوزه / محور درخواست"
                    rules={[{ required: true, message: t('validation.required') }]}
                  >
                    <Select
                      options={(lookups?.requestDomains ?? []).map((d) => ({
                        value: d.id,
                        label: d.label,
                      }))}
                    />
                  </Form.Item>

                  <Form.Item
                    name="urgency"
                    label="فوریت درخواست"
                    rules={[{ required: true, message: t('validation.required') }]}
                  >
                    <Select
                      options={[
                        { value: 'URGENT', label: 'ضروری' },
                        { value: 'IMPORTANT', label: 'مهم' },
                        { value: 'NORMAL', label: 'عادی' },
                      ]}
                    />
                  </Form.Item>

                  <Form.Item
                    name="purchaseType"
                    label="نوع خرید"
                    rules={[{ required: true, message: t('validation.required') }]}
                  >
                    <Select
                      options={[
                        { value: 'DOMESTIC', label: 'داخل' },
                        { value: 'FOREIGN', label: 'خارج' },
                      ]}
                    />
                  </Form.Item>

                  <Form.Item
                    name="domesticSupplierType"
                    label="نوع تأمین‌کننده"
                    rules={[{ required: true, message: t('validation.required') }]}
                  >
                    <Select options={supplierTypeOptions} />
                  </Form.Item>

                  <Form.Item
                    name="discoveryChannel"
                    label="مسیر / منبع شناسایی"
                    rules={[{ required: true, message: t('validation.required') }]}
                  >
                    <Select options={discoveryChannelOptions} />
                  </Form.Item>

                  <Form.Item
                    name="requiredDate"
                    label="زمان مورد نیاز (تقویم جلالی)"
                    rules={[{ required: true, message: t('validation.required') }]}
                    getValueProps={(val: string | undefined) => ({
                      value: val ? jalaliYmdToIso(val) : null,
                    })}
                    normalize={(iso: string | null) => (iso ? isoToJalaliYmd(iso) : '')}
                    extra={
                      <span
                        className={`text-xs font-semibold ${
                          !dateInterval.valid || dateInterval.isPast
                            ? 'text-danger'
                            : 'text-success'
                        }`}
                      >
                        {dateInterval.text}
                      </span>
                    }
                  >
                    <JalaliDatePicker className="w-full" allowClear={false} format="YYYY/MM/DD" />
                  </Form.Item>

                  <Form.Item
                    name="targetUtilizationLocation"
                    label="محل دقیق بهره‌برداری و یگان استفاده‌کننده"
                    rules={[
                      {
                        required: true,
                        type: 'array',
                        min: 1,
                        message: t('validation.required'),
                      },
                    ]}
                  >
                    <Select
                      mode="multiple"
                      allowClear
                      showSearch
                      options={(lookups?.utilizationLocations ?? []).map((loc) => ({
                        value: loc,
                        label: loc,
                      }))}
                      filterOption={(inputValue, option) =>
                        String(option?.label ?? '').includes(inputValue.trim())
                      }
                      placeholder={t('needRequests.locationPlaceholder')}
                    />
                  </Form.Item>

                  <Form.Item
                    name="initialDescription"
                    label="شرح و مشخصات اولیه محصول / سامانه / تجهیز"
                    className="md:col-span-2"
                    rules={[
                      { required: true, message: t('validation.required') },
                      { min: 5, message: t('validation.descriptionMin') },
                    ]}
                  >
                    <Input.TextArea rows={3} maxLength={4000} />
                  </Form.Item>

                  <Form.Item
                    name="discoveryNotes"
                    label="توضیحات و مستندات اولیه شناسایی"
                    className="md:col-span-2"
                  >
                    <Input.TextArea rows={2} maxLength={4000} />
                  </Form.Item>

                  <Form.Item
                    name="necessity"
                    label="علت و ضرورت درخواست"
                    className="md:col-span-2"
                    rules={[
                      { required: true, message: t('validation.required') },
                      { min: 5, message: t('validation.necessityMin') },
                    ]}
                  >
                    <Input.TextArea rows={3} maxLength={4000} />
                  </Form.Item>
                </div>

                {/* STEP 2 */}
                <div className={step === 1 ? 'space-y-4' : 'hidden'}>
                  <Form.List name="items">
                    {(fields, { add, remove }) => (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Typography.Text type="secondary" className="text-xs">
                            {t('needRequests.amountsInRial')}
                          </Typography.Text>
                          <Button
                            type="primary"
                            size="small"
                            icon={<PlusOutlined />}
                            onClick={() =>
                              add({
                                name: '',
                                model: '',
                                partNumber: '',
                                quantity: 1,
                                unit: 'DEVICE',
                                unitPriceRial: undefined,
                                unitPriceUsd: undefined,
                              })
                            }
                          >
                            افزودن قلم جدید
                          </Button>
                        </div>

                        {fields.map((field, index) => {
                          const currentItem = itemsWatch[index];
                          const unitPrice = Number(currentItem?.unitPriceRial || 0);
                          const unitPriceUsd = Number(currentItem?.unitPriceUsd || 0);
                          return (
                            <Card
                              key={field.key}
                              size="small"
                              className="bg-bg-elevated"
                              title={<Tag color="blue">قلم {toFaDigits(index + 1)}</Tag>}
                              extra={
                                <div className="flex gap-1.5">
                                  <Button
                                    size="small"
                                    icon={<CopyOutlined />}
                                    onClick={() => add({ ...currentItem })}
                                  >
                                    کپی
                                  </Button>
                                  {fields.length > 1 ? (
                                    <Button
                                      size="small"
                                      danger
                                      icon={<DeleteOutlined />}
                                      onClick={() => remove(field.name)}
                                    >
                                      حذف
                                    </Button>
                                  ) : null}
                                </div>
                              }
                            >
                              <div className="grid grid-cols-1 gap-x-3 md:grid-cols-6">
                                <Form.Item
                                  name={[field.name, 'name']}
                                  label="نام قلم"
                                  className="md:col-span-2"
                                  rules={[{ required: true, message: t('validation.required') }]}
                                >
                                  <Input maxLength={300} />
                                </Form.Item>

                                <Form.Item name={[field.name, 'model']} label="مدل">
                                  <Input dir="ltr" maxLength={120} />
                                </Form.Item>

                                <Form.Item name={[field.name, 'partNumber']} label="پارت‌نامبر">
                                  <Input dir="ltr" maxLength={120} />
                                </Form.Item>

                                <Form.Item
                                  name={[field.name, 'quantity']}
                                  label="تعداد"
                                  rules={[
                                    {
                                      validator: async (_, value: number | null) => {
                                        const unit = (form.getFieldValue([
                                          'items',
                                          field.name,
                                          'unit',
                                        ]) ?? 'DEVICE') as ItemUnit;
                                        if (value === null || value === undefined) {
                                          throw new Error(t('validation.required'));
                                        }
                                        const issue = itemQuantityError(unit, Number(value));
                                        if (issue) throw new Error(t(issue));
                                      },
                                    },
                                  ]}
                                >
                                  <InputNumber
                                    className="w-full"
                                    min={quantityFieldConstraints(currentItem?.unit).min}
                                    step={quantityFieldConstraints(currentItem?.unit).step}
                                    precision={
                                      quantityFieldConstraints(currentItem?.unit).precision
                                    }
                                  />
                                </Form.Item>

                                <Form.Item
                                  name={[field.name, 'unit']}
                                  label="واحد شمارش"
                                  rules={[{ required: true, message: t('validation.required') }]}
                                >
                                  <Select
                                    options={ITEM_UNIT_OPTIONS}
                                    onChange={(nextUnit: ItemUnit) => {
                                      const currentQty = form.getFieldValue([
                                        'items',
                                        field.name,
                                        'quantity',
                                      ]) as number | null | undefined;
                                      const coerced = coerceQuantityForUnit(currentQty, nextUnit);
                                      if (coerced !== currentQty) {
                                        form.setFieldValue(
                                          ['items', field.name, 'quantity'],
                                          coerced,
                                        );
                                      }
                                    }}
                                  />
                                </Form.Item>

                                <Form.Item
                                  name={[field.name, 'unitPriceRial']}
                                  label="برآورد قیمت واحد (ریال)"
                                  className="md:col-span-2"
                                  extra={
                                    <span className="text-[11px] font-semibold text-brand">
                                      {unitPrice > 0
                                        ? rialToPersianWords(unitPrice)
                                        : 'اختیاری — معادل به حروف فارسی (ریال)'}
                                    </span>
                                  }
                                >
                                  <NumericInput thousandSeparator min={0} />
                                </Form.Item>

                                <Form.Item
                                  name={[field.name, 'unitPriceUsd']}
                                  label="برآورد قیمت واحد (دلار)"
                                  className="md:col-span-2"
                                  extra={
                                    <span className="text-[11px] font-semibold text-accent">
                                      {unitPriceUsd > 0
                                        ? `${new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(unitPriceUsd)} دلار`
                                        : 'اختیاری — برآورد ارزی (دلار)'}
                                    </span>
                                  }
                                >
                                  <NumericInput thousandSeparator min={0} />
                                </Form.Item>
                              </div>
                            </Card>
                          );
                        })}
                      </div>
                    )}
                  </Form.List>

                  <Form.Item
                    name="approvalAuthorityLevel"
                    label={t('wizard.approvalLevelLabel')}
                    className="max-w-md"
                    rules={[{ required: true, message: t('validation.required') }]}
                  >
                    <Select
                      placeholder={t('wizard.approvalLevelPlaceholder')}
                      options={approvalLevelOptions}
                    />
                  </Form.Item>

                  <div className="sokan-cost-banner">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <small className="text-[12.5px] text-white/75">برآورد اولیه کل هزینه</small>
                        <span className="sokan-pill sokan-pill--gold">محاسبه هیبریدی</span>
                      </div>

                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[32px] leading-[1.2] font-bold tabular-nums text-white">
                        <span>
                          {estimateView.millionRial !== null
                            ? formatScaledAmount(estimateView.millionRial, true)
                            : '—'}{' '}
                          <small className="text-[13.5px] font-normal text-white/70">
                            {t('cost.millionRial')}
                          </small>
                        </span>
                        {estimateView.thousandUsd !== null ? (
                          <>
                            <span className="text-[22px] font-semibold text-white/55" aria-hidden>
                              +
                            </span>
                            <span className="text-[#e7c96b]">
                              {formatScaledAmount(estimateView.thousandUsd, true)}{' '}
                              <small className="text-[13.5px] font-normal text-[#e7c96b]/90">
                                {t('cost.thousandUsd')}
                              </small>
                            </span>
                          </>
                        ) : null}
                      </div>
                      {estimateView.fxRateRialPerUsd !== null ? (
                        <div className="text-[13px] font-medium text-white/85">
                          {formatScaledAmount(estimateView.fxRateRialPerUsd, true)}{' '}
                          {t('cost.fxRate')}
                        </div>
                      ) : null}

                      <div className="text-[12.5px] text-white/80">
                        {costInfo.totalCostRial > 0
                          ? rialToPersianWords(costInfo.totalCostRial)
                          : 'مبلغ از قیمت واحد اقلام محاسبه می‌شود'}
                      </div>
                    </div>

                    <div className="grid gap-2">
                      <div className="sokan-cost-glass flex items-center justify-between text-[13px]">
                        <span className="text-white/75">{t('wizard.itemsCountLabel')}</span>
                        <b>{toFaDigits(itemsWatch.length)}</b>
                      </div>
                      <div className="sokan-cost-glass flex items-center justify-between text-[13px]">
                        <span className="text-white/75">{t('wizard.approvalLevelLabel')}</span>
                        <b className="text-[#e7c96b]">{approvalLevelLabel}</b>
                      </div>
                    </div>
                  </div>
                </div>

                {/* STEP 3 */}
                {step === 2 ? (
                  <div className="space-y-4">
                    <Upload.Dragger
                      multiple
                      showUploadList={false}
                      beforeUpload={(file) => {
                        setAttachments((prev) => [
                          ...prev,
                          {
                            fileId: `att-${Date.now()}-${prev.length + 1}`,
                            fileName: file.name,
                            documentType: 'TECHNICAL_ANNEX',
                            fileSizeBytes: file.size,
                            mimeType: file.type || 'application/octet-stream',
                            stageCode: 'NEED_REGISTRATION',
                            version: 1,
                            fileObj: file,
                          },
                        ]);
                        return false;
                      }}
                    >
                      <p className="ant-upload-drag-icon">
                        <CloudUploadOutlined />
                      </p>
                      <p className="ant-upload-text">
                        فایل‌های پیوست را اینجا بکشید و رها کنید یا کلیک کنید
                      </p>
                      <p className="ant-upload-hint">
                        فرمت‌های مجاز: PDF, DOC, DOCX, XLS, XLSX, PNG, JPG (حداکثر ۲۰ مگابایت)
                      </p>
                    </Upload.Dragger>

                    <div className="flex justify-end">
                      <Button size="small" icon={<PaperClipOutlined />} onClick={handleAddMockFile}>
                        افزودن فایل نمونه
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {attachments.map((att, idx) => (
                        <div key={att.fileId} className="sokan-file flex-wrap justify-between">
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            <span className={`sokan-fx ${getExtClass(att.fileName)}`}>
                              {(att.fileName.split('.').pop() ?? 'FILE').toUpperCase().slice(0, 4)}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-[13px] font-semibold text-text-primary">
                                {att.fileName}
                              </div>
                              <div className="text-[11.5px] text-text-muted">
                                {formatFileSize(att.fileSizeBytes)} · نسخه ۱
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <Select<NeedDocumentType>
                              size="small"
                              className="w-36"
                              value={att.documentType}
                              options={DOCUMENT_TYPE_OPTIONS}
                              onChange={(nextType) => {
                                setAttachments((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, documentType: nextType } : item,
                                  ),
                                );
                              }}
                            />
                            <Button
                              size="small"
                              icon={<DownloadOutlined />}
                              onClick={() => handleDownloadAttachment(att)}
                              aria-label={t('needRequests.downloadFile')}
                            />
                            <Button
                              size="small"
                              danger
                              icon={<DeleteOutlined />}
                              onClick={() =>
                                setAttachments((prev) => prev.filter((_, i) => i !== idx))
                              }
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                {/* STEP 4 */}
                {step === 3 ? (
                  <div className="space-y-4">
                    <Alert
                      type="info"
                      showIcon
                      title={
                        <span>
                          {returnedDossier || draftDossier
                            ? 'شماره درخواست:'
                            : 'پیش‌نمایش شماره درخواست تخصیصی:'}{' '}
                          <span className="sokan-code ms-1 rounded bg-accent-soft px-2 py-0.5 text-accent">
                            {trackingPreview}
                          </span>
                        </span>
                      }
                    />

                    <div className="sokan-dg">
                      <div className="sokan-di sokan-di--full">
                        <small className="block text-[12px] text-text-muted">
                          {t('wizard.reviewTitle')}
                        </small>
                        <b className="block text-[13.5px] font-medium text-text-primary">
                          {watchedValues?.title || '—'}
                        </b>
                      </div>
                      <div className="sokan-di">
                        <small className="block text-[12px] text-text-muted">
                          {t('wizard.reviewUnit')}
                        </small>
                        <b className="block text-[13.5px] font-medium text-text-primary">
                          {lockedApplicantUnit || '—'}
                        </b>
                      </div>
                      <div className="sokan-di">
                        <small className="block text-[12px] text-text-muted">
                          حوزه / محور درخواست
                        </small>
                        <b className="block text-[13.5px] font-medium text-text-primary">
                          {watchedValues?.requestDomainId || '—'}
                        </b>
                      </div>
                      <div className="sokan-di">
                        <small className="block text-[12px] text-text-muted">
                          {t('wizard.reviewDate')}
                        </small>
                        <b className="block text-[13.5px] font-medium text-text-primary">
                          <span dir="ltr">{requiredDateWatch}</span> ({dateInterval.text})
                        </b>
                      </div>
                      <div className="sokan-di">
                        <small className="block text-[12px] text-text-muted">
                          محل دقیق بهره‌برداری
                        </small>
                        <b className="block text-[13.5px] font-medium text-text-primary">
                          {Array.isArray(watchedValues?.targetUtilizationLocation)
                            ? watchedValues.targetUtilizationLocation.join('، ') || '—'
                            : watchedValues?.targetUtilizationLocation || '—'}
                        </b>
                      </div>
                      <div className="sokan-di sokan-di--full">
                        <small className="block text-[12px] text-text-muted">برآورد کل هزینه</small>
                        <b className="block text-[13.5px] font-semibold tabular-nums text-text-primary">
                          {estimateView.millionRial !== null
                            ? `${formatScaledAmount(estimateView.millionRial, true)} ${t('cost.millionRial')}`
                            : 'تعیین نشده'}
                          {estimateView.thousandUsd !== null
                            ? ` · ${formatScaledAmount(estimateView.thousandUsd, true)} ${t('cost.thousandUsd')}`
                            : ''}
                          {estimateView.fxRateRialPerUsd !== null
                            ? ` · ${formatScaledAmount(estimateView.fxRateRialPerUsd, true)} ${t('cost.fxRate')}`
                            : ''}
                        </b>
                        {costInfo.totalCostRial > 0 ? (
                          <span className="mt-1 block text-[12px] font-normal text-text-muted">
                            {rialToPersianWords(costInfo.totalCostRial)}
                          </span>
                        ) : null}
                      </div>
                      <div className="sokan-di">
                        <small className="block text-[12px] text-text-muted">
                          {t('wizard.approvalLevelLabel')}
                        </small>
                        <b className="block text-[13.5px] font-medium text-text-primary">
                          {approvalLevelLabel}
                        </b>
                      </div>
                    </div>

                    <div className="sokan-note sokan-note--warn">
                      <LockOutlined className="mt-1 shrink-0" aria-hidden />
                      <div>
                        <b className="block font-semibold">{t('wizard.commitNoteTitle')}</b>
                        <span>{t('wizard.commitNoteBody')}</span>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle bg-bg-subtle px-5 py-3.5">
                <div className="text-[12.5px] text-text-muted">
                  ثبت‌کننده: <strong className="text-text-primary">{user?.fullName ?? '—'}</strong>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!returnedDossier ? (
                    <Button
                      onClick={() => void handleSaveDraft()}
                      loading={draftMutation.isPending}
                      className="min-h-[42px]"
                    >
                      {t('needRequests.saveDraft')}
                    </Button>
                  ) : null}
                  {step > 0 ? (
                    <Button
                      icon={<ArrowLeftOutlined className="rtl-mirror" />}
                      onClick={() => setStep((s) => Math.max(0, s - 1))}
                      className="min-h-[42px] rounded-[12px]"
                    >
                      {t('needRequests.prevStep')}
                    </Button>
                  ) : null}
                  {step < 3 ? (
                    <button
                      type="button"
                      onClick={() => void handleNextStep()}
                      className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[12px] border border-brand bg-brand px-5 text-[13.5px] font-medium text-on-primary transition-opacity hover:opacity-90"
                    >
                      <span>{t('needRequests.nextStep')}</span>
                      <ArrowRightOutlined className="rtl-mirror" aria-hidden />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSignModalOpen(true)}
                      className="sokan-btn-gold inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-[14px] px-5 text-[14px] font-semibold transition-all"
                    >
                      <SafetyCertificateOutlined aria-hidden />
                      <span>{t('needRequests.signAndSubmit')}</span>
                    </button>
                  )}
                </div>
              </div>
            </section>
          </Form>
        </div>
      </div>

      {user ? (
        <SignatureModal
          open={signModalOpen}
          user={user}
          loading={
            createMutation.isPending || resubmitMutation.isPending || submitDraftMutation.isPending
          }
          onCancel={() => setSignModalOpen(false)}
          onConfirm={() => void handleConfirmSubmit()}
        />
      ) : null}
    </div>
  );
}
