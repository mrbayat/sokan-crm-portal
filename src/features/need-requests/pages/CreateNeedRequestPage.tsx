import {
  CheckOutlined,
  CloudUploadOutlined,
  CopyOutlined,
  DeleteOutlined,
  DownloadOutlined,
  PaperClipOutlined,
  PlusOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  App,
  AutoComplete,
  Button,
  Card,
  Descriptions,
  Form,
  Input,
  InputNumber,
  Select,
  Tag,
  Typography,
  Upload,
} from 'antd';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { sessionQueryOptions } from '@/features/auth';
import { JalaliDatePicker } from '@/shared/components/JalaliDatePicker';
import { dayjs } from '@/shared/utils/date';
import {
  needRequestLookupsQueryOptions,
  needRequestsListQueryOptions,
  useCreateNeedRequestMutation,
} from '../api/needRequestApi';
import { SignatureModal } from '../components/SignatureModal';
import {
  createNeedRequestSchema,
  type CreateNeedRequestInput,
  type NeedDocumentType,
  type NeedRequestAttachment,
  type NeedRequestItem,
} from '../schemas/needRequestSchemas';
import {
  buildTrackingCode,
  computeItemsHybridCost,
  DISCOVERY_CHANNEL_OPTIONS,
  DOCUMENT_TYPE_OPTIONS,
  formatFileSize,
  formatRial,
  getJalaliIntervalInfo,
  ITEM_UNIT_OPTIONS,
  parseJalaliDateString,
  rialToPersianWords,
  toFaDigits,
} from '../utils/needRequestFormatters';

interface AttachmentDraft extends NeedRequestAttachment {
  fileObj?: File | undefined;
}

interface WizardFormValues {
  title: string;
  applicantUnitId: string;
  requestDomainId: string;
  urgency: 'URGENT' | 'IMPORTANT' | 'NORMAL';
  purchaseType: 'DOMESTIC' | 'FOREIGN';
  domesticSupplierType?: 'INDUSTRY' | 'PRIVATE_COMPANY' | null | undefined;
  discoveryChannel: 'INDUSTRY' | 'KNOWLEDGE_BASED' | 'EXHIBITION' | 'EXPERT_REVIEW' | 'OTHER';
  requiredDate: string;
  targetUtilizationLocation: string;
  initialDescription: string;
  discoveryNotes?: string | undefined;
  necessity: string;
  items: NeedRequestItem[];
  manualCostEstimate?: number | undefined;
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
  const [form] = Form.useForm<WizardFormValues>();

  const [step, setStep] = useState(0);
  const [attachments, setAttachments] = useState<AttachmentDraft[]>([]);
  const [signModalOpen, setSignModalOpen] = useState(false);

  const sessionQuery = useQuery(sessionQueryOptions);
  const lookupsQuery = useQuery(needRequestLookupsQueryOptions);
  const listQuery = useQuery(needRequestsListQueryOptions);
  const createMutation = useCreateNeedRequestMutation();

  const user = sessionQuery.data ?? null;
  const lookups = lookupsQuery.data;

  const watchedValues = Form.useWatch([], form);
  const rawItemsWatch = Form.useWatch('items', form);
  const itemsWatch = useMemo(() => rawItemsWatch ?? [], [rawItemsWatch]);
  const manualCostWatch = Form.useWatch('manualCostEstimate', form) ?? 0;
  const requiredDateWatch = Form.useWatch('requiredDate', form) ?? '1406-03-01';

  const costInfo = useMemo(
    () => computeItemsHybridCost(itemsWatch, Number(manualCostWatch || 0)),
    [itemsWatch, manualCostWatch],
  );

  const dateInterval = useMemo(() => getJalaliIntervalInfo(requiredDateWatch), [requiredDateWatch]);

  const nextSeq = (listQuery.data?.length ?? 5) + 1;
  const previewTrackingCode = buildTrackingCode({
    purchaseType: watchedValues?.purchaseType ?? 'DOMESTIC',
    domesticSupplierType: watchedValues?.domesticSupplierType ?? 'INDUSTRY',
    requestDomainId: watchedValues?.requestDomainId ?? 'حوزه ۱',
    seqNumber: nextSeq,
  });

  const handleDownloadAttachment = (att: AttachmentDraft) => {
    const blob =
      att.fileObj ??
      new Blob([`سامانه سکان\nنام فایل: ${att.fileName}\nنوع مدرک: ${att.documentType}`], {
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
      try {
        await form.validateFields([
          'title',
          'applicantUnitId',
          'requestDomainId',
          'urgency',
          'purchaseType',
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
        await form.validateFields(['items']);
      } catch {
        return;
      }
    }
    setStep((s) => Math.min(3, s + 1));
  };

  const handleConfirmSubmit = async () => {
    const values = form.getFieldsValue(true);
    if (!dateInterval.valid || dateInterval.isPast) {
      message.error(dateInterval.text);
      setSignModalOpen(false);
      setStep(0);
      return;
    }

    const payload: CreateNeedRequestInput = {
      title: values.title,
      applicantUnitId: values.applicantUnitId,
      requestDomainId: values.requestDomainId,
      urgency: values.urgency,
      purchaseType: values.purchaseType,
      domesticSupplierType: values.domesticSupplierType ?? null,
      discoveryChannel: values.discoveryChannel,
      requiredDate: values.requiredDate,
      targetUtilizationLocation: values.targetUtilizationLocation,
      initialDescription: values.initialDescription,
      discoveryNotes: values.discoveryNotes || null,
      necessity: values.necessity,
      estimatedCostRial: costInfo.totalCostRial,
      items: values.items.map((item: NeedRequestItem, idx: number) => ({
        ...item,
        sortOrder: idx + 1,
        quantity: Number(item.quantity || 1),
        unitPriceRial: item.unitPriceRial != null ? Number(item.unitPriceRial) : null,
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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Typography.Title level={4} className="m-0">
          {t('needRequests.createTitle')}
        </Typography.Title>
        <Button onClick={() => void navigate('/')}>{t('needRequests.backToCartable')}</Button>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {stepsItems.map((s, idx) => {
          const isActive = idx === step;
          const isDone = idx < step;
          return (
            <button
              key={s.title}
              type="button"
              onClick={() => setStep(idx)}
              className={`flex items-center gap-2.5 rounded-[10px] border-[1.5px] px-3.5 py-2.5 text-start transition-colors ${
                isActive
                  ? 'border-brand bg-bg-hover'
                  : isDone
                    ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/35'
                    : 'border-border-base bg-bg-surface hover:border-brand/50'
              }`}
            >
              <span
                className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-extrabold tabular-nums ${
                  isActive
                    ? 'bg-brand text-white'
                    : isDone
                      ? 'bg-success text-white'
                      : 'bg-border-base text-text-secondary'
                }`}
              >
                {isDone ? <CheckOutlined /> : toFaDigits(idx + 1)}
              </span>
              <div className="min-w-0">
                <div className="truncate text-[12.5px] font-bold text-text-primary">{s.title}</div>
                <div className="truncate text-[11px] text-text-secondary">{s.description}</div>
              </div>
            </button>
          );
        })}
      </div>

      <Form<WizardFormValues>
        form={form}
        layout="vertical"
        initialValues={{
          applicantUnitId: 'یگان ۱',
          requestDomainId: 'حوزه ۱',
          urgency: 'URGENT',
          purchaseType: 'DOMESTIC',
          domesticSupplierType: 'INDUSTRY',
          discoveryChannel: 'KNOWLEDGE_BASED',
          requiredDate: '1406-03-01',
          targetUtilizationLocation: '',
          items: [
            {
              name: '',
              model: '',
              partNumber: '',
              quantity: 1,
              unit: 'DEVICE',
              unitPriceRial: undefined,
              specifications: '',
            },
          ],
        }}
      >
        <Card
          variant="outlined"
          title={stepsItems[step]?.title}
          extra={
            <Tag color="blue">{t('needRequests.stepOf', { current: toFaDigits(step + 1) })}</Tag>
          }
        >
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
              <Select
                options={(lookups?.applicantUnits ?? []).map((u) => ({
                  value: u.id,
                  label: u.label,
                }))}
              />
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

            <Form.Item name="domesticSupplierType" label="نوع تأمین‌کننده داخلی">
              <Select
                allowClear
                options={[
                  { value: 'INDUSTRY', label: 'صنعت' },
                  { value: 'PRIVATE_COMPANY', label: 'شرکت خصوصی' },
                ]}
              />
            </Form.Item>

            <Form.Item
              name="discoveryChannel"
              label="مسیر / منبع شناسایی"
              rules={[{ required: true, message: t('validation.required') }]}
            >
              <Select options={DISCOVERY_CHANNEL_OPTIONS} />
            </Form.Item>

            <Form.Item
              name="requiredDate"
              label="زمان مورد نیاز (تقویم جلالی)"
              rules={[{ required: true, message: t('validation.required') }]}
              extra={
                <span
                  className={`text-xs font-semibold ${
                    !dateInterval.valid || dateInterval.isPast ? 'text-danger' : 'text-success'
                  }`}
                >
                  {dateInterval.text}
                </span>
              }
            >
              <JalaliDatePicker
                className="w-full"
                allowClear={false}
                value={jalaliYmdToIso(requiredDateWatch)}
                onChange={(iso) => {
                  form.setFieldValue('requiredDate', isoToJalaliYmd(iso));
                }}
              />
            </Form.Item>

            <Form.Item
              name="targetUtilizationLocation"
              label="محل دقیق بهره‌برداری و یگان استفاده‌کننده"
              rules={[{ required: true, message: t('validation.required') }]}
            >
              <AutoComplete
                options={(lookups?.utilizationLocations ?? []).map((loc) => ({ value: loc }))}
                filterOption={(inputValue, option) =>
                  (option?.value ?? '').includes(inputValue.trim())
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
                          specifications: '',
                        })
                      }
                    >
                      افزودن قلم جدید
                    </Button>
                  </div>

                  {fields.map((field, index) => {
                    const currentItem = itemsWatch[index];
                    const unitPrice = Number(currentItem?.unitPriceRial || 0);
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
                            rules={[{ required: true, message: t('validation.required') }]}
                          >
                            <InputNumber min={1} className="w-full" />
                          </Form.Item>

                          <Form.Item
                            name={[field.name, 'unit']}
                            label="واحد شمارش"
                            rules={[{ required: true, message: t('validation.required') }]}
                          >
                            <Select options={ITEM_UNIT_OPTIONS} />
                          </Form.Item>

                          <Form.Item
                            name={[field.name, 'unitPriceRial']}
                            label="برآورد قیمت واحد (ریال)"
                            className="md:col-span-3"
                            extra={
                              <span className="text-[11px] font-semibold text-brand">
                                {unitPrice > 0
                                  ? rialToPersianWords(unitPrice)
                                  : 'اختیاری — معادل به حروف فارسی (ریال)'}
                              </span>
                            }
                          >
                            <InputNumber
                              min={0}
                              className="w-full"
                              dir="ltr"
                              formatter={(val) =>
                                `${val ?? ''}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
                              }
                            />
                          </Form.Item>

                          <Form.Item
                            name={[field.name, 'specifications']}
                            label="مشخصات"
                            className="md:col-span-3"
                          >
                            <Input maxLength={2000} />
                          </Form.Item>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </Form.List>

            <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/60 p-4 dark:border-blue-900 dark:bg-blue-950/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-text-primary">
                    برآورد اولیه کل هزینه (ریال) — مدل هیبریدی
                  </div>
                  <div className="text-xs text-text-secondary">
                    {costInfo.mode === 'AUTO_FROM_ITEMS'
                      ? 'چون قیمت واحد برای حداقل یک قلم ثبت شده، مبلغ کل به‌صورت خودکار محاسبه و قفل شده است.'
                      : 'در صورت ندانستن قیمت جزءبه‌جزء اقلام، می‌توانید برآورد اولیه کل هزینه را مستقیماً اینجا وارد کنید.'}
                  </div>
                </div>
                <Tag color={costInfo.mode === 'AUTO_FROM_ITEMS' ? 'success' : 'blue'}>
                  {costInfo.mode === 'AUTO_FROM_ITEMS'
                    ? 'محاسبه خودکار از ریز اقلام'
                    : 'ورود دستی برآورد کلی'}
                </Tag>
              </div>

              <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-2">
                {costInfo.mode === 'AUTO_FROM_ITEMS' ? (
                  <Input
                    readOnly
                    dir="ltr"
                    value={costInfo.totalCostRial.toLocaleString('en-US')}
                  />
                ) : (
                  <Form.Item name="manualCostEstimate" className="mb-0">
                    <InputNumber
                      min={0}
                      dir="ltr"
                      className="w-full"
                      placeholder={t('needRequests.manualCostPlaceholder')}
                      formatter={(val) => `${val ?? ''}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    />
                  </Form.Item>
                )}
                <div className="text-xs font-semibold text-brand">
                  {costInfo.totalCostRial > 0
                    ? `معادل به حروف: ${rialToPersianWords(costInfo.totalCostRial)}`
                    : 'مبلغی وارد نشده است'}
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
                  فرمت‌های مجاز: PDF, DOC, DOCX, XLS, XLSX, PNG, JPG, JPEG (حداکثر ۲۰ مگابایت)
                </p>
              </Upload.Dragger>

              <div className="flex justify-end">
                <Button size="small" icon={<PaperClipOutlined />} onClick={handleAddMockFile}>
                  افزودن فایل نمونه
                </Button>
              </div>

              <div className="space-y-2">
                {attachments.map((att, idx) => (
                  <div
                    key={att.fileId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-base bg-bg-surface px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-bg-hover text-[11px] font-extrabold text-brand">
                        {(att.fileName.split('.').pop() ?? 'FILE').toUpperCase().slice(0, 4)}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold">{att.fileName}</div>
                        <div className="text-[11px] text-text-secondary">
                          {formatFileSize(att.fileSizeBytes)} · نسخه ۱
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Select<NeedDocumentType>
                        size="small"
                        className="w-44"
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
                      >
                        {t('needRequests.downloadFile')}
                      </Button>
                      <Button
                        size="small"
                        danger
                        icon={<DeleteOutlined />}
                        onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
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
                type="success"
                showIcon
                title={
                  <span>
                    پیش‌نمایش شماره درخواست تخصیصی:{' '}
                    <Tag color="blue" className="font-mono font-bold">
                      <span dir="ltr">{previewTrackingCode}</span>
                    </Tag>
                  </span>
                }
              />

              <Descriptions bordered column={{ xs: 1, md: 2 }} size="small">
                <Descriptions.Item label="عنوان" span={2}>
                  {watchedValues?.title || '—'}
                </Descriptions.Item>
                <Descriptions.Item label="یگان متقاضی">
                  {watchedValues?.applicantUnitId || '—'}
                </Descriptions.Item>
                <Descriptions.Item label="حوزه / محور درخواست">
                  {watchedValues?.requestDomainId || '—'}
                </Descriptions.Item>
                <Descriptions.Item label="زمان مورد نیاز">
                  <span dir="ltr">{requiredDateWatch}</span> ({dateInterval.text})
                </Descriptions.Item>
                <Descriptions.Item label="محل دقیق بهره‌برداری">
                  {watchedValues?.targetUtilizationLocation || '—'}
                </Descriptions.Item>
                <Descriptions.Item label="برآورد کل هزینه (ریال)" span={2}>
                  {costInfo.totalCostRial > 0
                    ? `${formatRial(costInfo.totalCostRial)} ریال (${rialToPersianWords(costInfo.totalCostRial)})`
                    : 'تعیین نشده'}
                </Descriptions.Item>
              </Descriptions>
            </div>
          ) : null}
        </Card>
      </Form>

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-bg-surface px-4 py-3 shadow-md dark:border-blue-900">
        <div className="text-xs text-text-secondary">
          ثبت‌کننده: <strong className="text-text-primary">{user?.fullName ?? '—'}</strong>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {step > 0 ? (
            <Button onClick={() => setStep((s) => Math.max(0, s - 1))}>
              {t('needRequests.prevStep')}
            </Button>
          ) : null}
          {step < 3 ? (
            <Button type="primary" onClick={() => void handleNextStep()}>
              {t('needRequests.nextStep')}
            </Button>
          ) : (
            <Button
              type="primary"
              className="bg-success"
              icon={<SafetyCertificateOutlined />}
              onClick={() => setSignModalOpen(true)}
            >
              {t('needRequests.signAndSubmit')}
            </Button>
          )}
        </div>
      </div>

      {user ? (
        <SignatureModal
          open={signModalOpen}
          user={user}
          loading={createMutation.isPending}
          onCancel={() => setSignModalOpen(false)}
          onConfirm={() => void handleConfirmSubmit()}
        />
      ) : null}
    </div>
  );
}
