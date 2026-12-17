import {
  DeleteOutlined,
  DownloadOutlined,
  NodeIndexOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import { Alert, App, Button, Form, Input, InputNumber, Select, theme, Upload } from 'antd';
import type { UploadProps } from 'antd';
import type { NamePath } from 'antd/es/form/interface';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isDeputyRole, type AuthUser } from '@/features/auth';
import { isHttpError } from '@/shared/api/problemDetails';
import { applyProblemDetailsToAntdForm } from '@/shared/forms/antdZod';
import {
  needRequestLookupsQueryOptions,
  useSubmitStageActionMutation,
} from '../api/needRequestApi';
import type { NeedRequestAttachment, NeedRequestDossier } from '../schemas/needRequestSchemas';
import {
  STAGE_FORM_CONFIGS,
  STAGE_SCHEMA_BY_CODE,
  STAGE3_IMPACT_RANGE_BY_IMPORTANCE,
  type ActionablePhase1StageCode,
  type AllocationRow,
  type Stage3Importance,
  type StageFieldDef,
} from '../schemas/stageWorkflowSchemas';
import {
  formatFileSize,
  getStageMeta,
  normalizeDigits,
  toFaDigits,
} from '../utils/needRequestFormatters';
import { DecisionCardGroup, type DecisionCardTone } from './DecisionCardGroup';
import { QuantityAllocationField } from './QuantityAllocationField';
import { SignatureModal } from './SignatureModal';
import { YesNoChoice } from './YesNoChoice';

const ALLOCATION_FIELDS = new Set(['depotAllocations', 'utilizationAllocations']);

function toVisibleIssuePath(issuePath: ReadonlyArray<string | number>): NamePath {
  const path = issuePath.map((part) => (typeof part === 'number' ? part : String(part)));
  const root = path[0];
  if (typeof root === 'string' && ALLOCATION_FIELDS.has(root) && path.length > 1) {
    return root;
  }
  return path;
}

const STAGE4_SECTION_FIELDS = new Set([
  'structureExistsInSystem',
  'designedStructureSummary',
  'structureApprovalRef',
  'proposedDeploymentLocation',
  'proposedOrganization',
]);

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(['pdf', 'doc', 'docx', 'xls', 'xlsx', 'png', 'jpg', 'jpeg']);

interface StageWorkflowFormProps {
  stageCode: ActionablePhase1StageCode;
  dossier: NeedRequestDossier;
  user: AuthUser;
  onRefreshDossier: () => void;
  onSubmitted?: (updated: NeedRequestDossier) => void;
}

export function StageWorkflowForm({
  stageCode,
  dossier,
  user,
  onRefreshDossier,
  onSubmitted,
}: StageWorkflowFormProps) {
  const { t } = useTranslation('common');
  const { message } = App.useApp();
  const { token } = theme.useToken();
  const [form] = Form.useForm<Record<string, unknown>>();
  const [attachments, setAttachments] = useState<NeedRequestAttachment[]>([]);
  const [signOpen, setSignOpen] = useState(false);
  const [pendingPayload, setPendingPayload] = useState<Record<string, unknown> | null>(null);
  const [formError, setFormError] = useState<{ status?: number; text: string } | null>(null);

  const mutation = useSubmitStageActionMutation(dossier.id, stageCode);

  useEffect(() => {
    if (stageCode !== 'DOCUMENT_COMPLETION' || dossier.status !== 'RETURNED') return;
    const prior = [...dossier.submissions]
      .reverse()
      .find(
        (submission) =>
          submission.stage === 'DOCUMENT_COMPLETION' &&
          (submission.questionAnswers?.length ?? 0) > 0,
      );
    if (!prior?.questionAnswers) return;
    const answers: Record<string, string> = {};
    for (const answer of prior.questionAnswers) {
      answers[answer.questionCode] = answer.answerText;
    }
    form.setFieldsValue({
      answers,
      supplementaryNotes: prior.payload.supplementaryNotes,
    });
  }, [dossier.status, dossier.submissions, form, stageCode]);
  const lookupsQuery = useQuery({
    ...needRequestLookupsQueryOptions,
    enabled: stageCode === 'OPERATIONAL_COMPLIANCE',
  });
  const provinceOptions = (lookupsQuery.data?.provinces ?? []).map((p) => ({
    value: p.id,
    label: p.label,
  }));
  const utilizationLocationOptions = (lookupsQuery.data?.utilizationLocations ?? []).map(
    (location) => ({
      value: location,
      label: location,
    }),
  );
  const config = STAGE_FORM_CONFIGS[stageCode];
  const resolveFieldLabel = (field: StageFieldDef): string => {
    if (field.name === 'finalOpinion' && isDeputyRole(user.roleCode)) {
      return t('phase1.common.finalOpinionDeputy');
    }
    return t(field.labelKey);
  };

  const watchedActionResult = Form.useWatch('actionResult', form) as string | undefined;
  const watchedOpsDecision = Form.useWatch('operationsFinalDecision', form) as string | undefined;
  const watchedStage3Importance = Form.useWatch('operationalImportance', form) as
    Stage3Importance | undefined;
  const watchedRequiredQuantity = Form.useWatch('requiredQuantity', form) as number | undefined;
  const watchedDepotAllocations = Form.useWatch('depotAllocations', form) as
    AllocationRow[] | undefined;

  const isStage3 = stageCode === 'OPERATIONAL_COMPLIANCE';
  const isStage4 = stageCode === 'STRUCTURE_REVIEW';
  const watchedRequiresStructure = Form.useWatch('requiresStructure', form) as string | undefined;
  const watchedStructureExistsInSystem = Form.useWatch('structureExistsInSystem', form) as
    string | undefined;
  const structureSectionDisabled = isStage4 && watchedRequiresStructure === 'NO';
  const showNewStructureBanner =
    isStage4 && !structureSectionDisabled && watchedStructureExistsInSystem === 'NO';
  const stage3ImpactRange =
    isStage3 && watchedStage3Importance
      ? STAGE3_IMPACT_RANGE_BY_IMPORTANCE[watchedStage3Importance]
      : null;

  const hasValidDepotToCopy =
    Array.isArray(watchedDepotAllocations) &&
    watchedDepotAllocations.some((r) => (Number(r.quantity) || 0) > 0 || (r.location ?? '').trim());

  const handleCopyDepotToUtilization = () => {
    const cloned = (watchedDepotAllocations ?? []).map((r) => ({
      quantity: Number(r.quantity) || 0,
      location: r.location ?? '',
    }));
    form.setFields([{ name: 'utilizationAllocations', value: cloned, errors: [] }]);
  };

  const isRejectDecision = watchedActionResult === 'REJECT' || watchedOpsDecision === 'REJECT';

  useEffect(() => {
    if (!structureSectionDisabled) return;
    form.setFields([...STAGE4_SECTION_FIELDS].map((name) => ({ name, errors: [] })));
  }, [form, structureSectionDisabled]);

  useEffect(() => {
    if (!isRejectDecision) return;
    form.setFields(
      config.fields
        .filter((field) => field.control !== 'files' && field.name !== 'finalOpinion')
        .map((field) => ({ name: field.name as NamePath, errors: [] })),
    );
  }, [config.fields, form, isRejectDecision]);

  const isStage6 = stageCode === 'FINAL_OPERATIONAL_APPROVAL';
  const activeDecisionValue = isStage6 ? watchedOpsDecision : watchedActionResult;

  const getDecisionSummary = (): {
    label: string;
    destination?: string | undefined;
    tone: DecisionCardTone;
    ctaLabel: string;
    opinionPlaceholder: string;
  } | null => {
    if (!config.hasCommonFinalSection) return null;

    if (!activeDecisionValue) {
      return {
        label: '',
        tone: 'positive',
        ctaLabel: t(config.submitButtonKey),
        opinionPlaceholder: t('phase1.common.finalOpinionPlaceholders.default'),
      };
    }

    if (isStage6) {
      if (activeDecisionValue === 'APPROVE_TO_UNIT') {
        return {
          label: t('phase1.step6.finalDecisionOptions.APPROVE_TO_UNIT'),
          destination: t('phase1.step6.finalDecisionSubtitles.APPROVE_TO_UNIT'),
          tone: 'positive',
          ctaLabel: t('phase1.btnFinalApprove'),
          opinionPlaceholder: t('phase1.common.finalOpinionPlaceholders.APPROVE_NEXT'),
        };
      }
      if (activeDecisionValue === 'RETURN_TO_PLANNING') {
        return {
          label: t('phase1.step6.finalDecisionOptions.RETURN_TO_PLANNING'),
          destination: t('phase1.step6.finalDecisionSubtitles.RETURN_TO_PLANNING'),
          tone: 'warning',
          ctaLabel: t('phase1.common.cta.RETURN_TO_PLANNING'),
          opinionPlaceholder: t('phase1.common.finalOpinionPlaceholders.RETURN_FOR_REVISION'),
        };
      }
      if (activeDecisionValue === 'RETURN_TO_COMPLIANCE') {
        return {
          label: t('phase1.step6.finalDecisionOptions.RETURN_TO_COMPLIANCE'),
          destination: t('phase1.step6.finalDecisionSubtitles.RETURN_TO_COMPLIANCE'),
          tone: 'warning',
          ctaLabel: t('phase1.common.cta.RETURN_TO_COMPLIANCE'),
          opinionPlaceholder: t('phase1.common.finalOpinionPlaceholders.RETURN_FOR_REVISION'),
        };
      }
      return {
        label: t('phase1.step6.finalDecisionOptions.REJECT'),
        destination: t('phase1.step6.finalDecisionSubtitles.REJECT'),
        tone: 'danger',
        ctaLabel: t('phase1.common.cta.REJECT'),
        opinionPlaceholder: t('phase1.common.finalOpinionPlaceholders.REJECT'),
      };
    }

    if (activeDecisionValue === 'APPROVE_NEXT') {
      return {
        label: t('phase1.common.actionOptions.APPROVE_NEXT'),
        destination: t(`phase1.common.actionSubtitles.APPROVE_NEXT.${stageCode}`),
        tone: 'positive',
        ctaLabel: t('phase1.common.cta.APPROVE_NEXT'),
        opinionPlaceholder: t('phase1.common.finalOpinionPlaceholders.APPROVE_NEXT'),
      };
    }
    if (activeDecisionValue === 'RETURN_FOR_REVISION') {
      return {
        label: t('phase1.common.actionOptions.RETURN_FOR_REVISION'),
        destination: t(
          stageCode === 'TECHNICAL_LIAISON_REVIEW'
            ? 'phase1.common.actionSubtitles.RETURN_TO_DOCUMENT_COMPLETION'
            : 'phase1.common.actionSubtitles.RETURN_FOR_REVISION',
        ),
        tone: 'warning',
        ctaLabel: t('phase1.common.cta.RETURN_FOR_REVISION'),
        opinionPlaceholder: t('phase1.common.finalOpinionPlaceholders.RETURN_FOR_REVISION'),
      };
    }
    return {
      label: t('phase1.common.actionOptions.REJECT'),
      destination: t('phase1.common.actionSubtitles.REJECT'),
      tone: 'danger',
      ctaLabel: t('phase1.common.cta.REJECT'),
      opinionPlaceholder: t('phase1.common.finalOpinionPlaceholders.REJECT'),
    };
  };

  const decisionMeta = getDecisionSummary();

  // Group fields by sectionKey preserving exact order from docs/project-document.md v2.2.0
  const sections: { sectionKey: string; fields: StageFieldDef[] }[] = [];
  for (const field of config.fields) {
    const existing = sections.find((s) => s.sectionKey === field.sectionKey);
    if (existing) {
      existing.fields.push(field);
    } else {
      sections.push({ sectionKey: field.sectionKey, fields: [field] });
    }
  }

  const handleBeforeUpload: UploadProps['beforeUpload'] = (file) => {
    const ext = (file.name.split('.').pop() ?? '').toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      message.error(t('phase1.step7.attachmentInvalidExt'));
      return Upload.LIST_IGNORE;
    }
    if (file.size > MAX_FILE_BYTES) {
      message.error(t('phase1.step7.attachmentTooLarge'));
      return Upload.LIST_IGNORE;
    }
    const newAtt: NeedRequestAttachment = {
      fileId: `s7-att-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      fileName: file.name,
      documentType: 'OTHER',
      fileSizeBytes: file.size,
      mimeType: file.type || 'application/octet-stream',
      stageCode: 'DOCUMENT_COMPLETION',
      version: 1,
    };
    setAttachments((prev) => [...prev, newAtt]);
    return false;
  };

  const handleDownloadLocalAttachment = (att: NeedRequestAttachment) => {
    const blob = new Blob([`SOKAN\n${att.fileName}`], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = att.fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleValidateAndOpenSign = () => {
    setFormError(null);
    const rawValues = form.getFieldsValue(true) as Record<string, unknown>;
    const rawAnswers = (rawValues['answers'] as Record<string, unknown> | undefined) ?? {};
    const hasAnswersFields = config.fields.some(
      (f) => Array.isArray(f.name) && f.name[0] === 'answers',
    );
    const normalizedAnswers: Record<string, unknown> = { ...rawAnswers };
    if (hasAnswersFields) {
      for (const f of config.fields) {
        if (Array.isArray(f.name) && f.name[0] === 'answers') {
          const qKey = f.name[1];
          if (normalizedAnswers[qKey] === undefined || normalizedAnswers[qKey] === null) {
            normalizedAnswers[qKey] = '';
          }
        }
      }
    }

    if (isStage3) {
      const reqQty = Number(rawValues['requiredQuantity']) || 0;
      const depotRows = (rawValues['depotAllocations'] as AllocationRow[] | undefined) ?? [];
      const utilRows = (rawValues['utilizationAllocations'] as AllocationRow[] | undefined) ?? [];
      const fmtRows = (rows: AllocationRow[]) =>
        rows
          .filter((r) => r.quantity > 0 && r.location.trim())
          .map((r) => `${r.quantity}×${r.location.trim()}`)
          .join('، ');
      normalizedAnswers['complianceQ2'] =
        reqQty > 0
          ? `تعداد: ${reqQty} | انبار: ${fmtRows(depotRows)} | بهره‌برداری: ${fmtRows(utilRows)}`
          : '';
    }

    const candidate: Record<string, unknown> = {
      ...rawValues,
      ...(hasAnswersFields ? { answers: normalizedAnswers } : {}),
      ...(isStage3
        ? {
            depotAllocations: (
              (rawValues['depotAllocations'] as AllocationRow[] | undefined) ?? []
            ).filter((r) => (Number(r.quantity) || 0) > 0 || (r.location ?? '').trim().length > 0),
            utilizationAllocations: (
              (rawValues['utilizationAllocations'] as AllocationRow[] | undefined) ?? []
            ).filter((r) => (Number(r.quantity) || 0) > 0 || (r.location ?? '').trim().length > 0),
          }
        : {}),
      lockVersion: dossier.lockVersion,
      ...(config.hasFileUpload ? { attachments } : {}),
    };

    const schema = STAGE_SCHEMA_BY_CODE[stageCode];
    const parsed = schema.safeParse(candidate);

    // Always clear previous field errors first so fixed fields do not stay red
    const clearFields = config.fields
      .filter((f) => f.control !== 'files')
      .map((f) => ({ name: f.name as NamePath, errors: [] as string[] }));

    if (!parsed.success) {
      const errorMap = new Map<string, { name: NamePath; errors: string[] }>();
      for (const f of clearFields) {
        const key = Array.isArray(f.name) ? f.name.join('.') : String(f.name);
        errorMap.set(key, { name: f.name, errors: [] });
      }

      let firstErrorName: NamePath | null = null;
      for (const issue of parsed.error.issues) {
        const path = toVisibleIssuePath(issue.path);
        const key = Array.isArray(path) ? path.join('.') : String(path);
        let translated = t('validation.required');
        if (issue.message === 'phase1.step3.validation.impactOutOfRange' && stage3ImpactRange) {
          translated = t(issue.message, {
            min: toFaDigits(stage3ImpactRange.min),
            max: toFaDigits(stage3ImpactRange.max),
          });
        } else if (issue.message.startsWith('validation.') || issue.message.startsWith('phase1.')) {
          translated = t(issue.message);
        }
        if (!firstErrorName) {
          firstErrorName = path;
        }
        const existing = errorMap.get(key);
        if (existing) {
          if (!existing.errors.includes(translated)) {
            existing.errors.push(translated);
          }
        } else {
          errorMap.set(key, { name: path, errors: [translated] });
        }
      }

      form.setFields(Array.from(errorMap.values()));
      if (firstErrorName) {
        form.scrollToField(firstErrorName, { behavior: 'smooth', block: 'center' });
      }
      return;
    }

    form.setFields(clearFields);
    setPendingPayload(parsed.data as Record<string, unknown>);
    setSignOpen(true);
  };

  const handleConfirmSign = async () => {
    if (!pendingPayload) return;
    setFormError(null);

    try {
      const updated = await mutation.mutateAsync(pendingPayload);
      setSignOpen(false);
      setPendingPayload(null);
      message.success(
        t('phase1.common.submitSuccess', { stage: getStageMeta(updated.currentStage).title }),
      );
      onSubmitted?.(updated);
    } catch (error) {
      setSignOpen(false);
      if (isHttpError(error)) {
        if (error.status === 409) {
          setFormError({
            status: 409,
            text: error.problem.detail ?? t('phase1.common.conflictError'),
          });
          return;
        }
        if (error.status === 422) {
          const msg = applyProblemDetailsToAntdForm(form, error.problem);
          setFormError({
            status: 422,
            text: msg ?? error.problem.detail ?? t('phase1.common.validationError'),
          });
          return;
        }
        setFormError({
          status: error.status,
          text: error.problem.detail ?? error.problem.title,
        });
        return;
      }
      setFormError({ text: t('phase1.common.unknownError') });
    }
  };

  const renderControl = (field: StageFieldDef, disabled = false) => {
    if (field.control === 'yes-no') {
      return <YesNoChoice yesLabel={t('phase1.step4.yes')} noLabel={t('phase1.step4.no')} />;
    }
    if (field.control === 'decision-cards') {
      const options = (field.options ?? []).map((opt) => {
        const subtitleKey =
          opt.value === 'APPROVE_NEXT'
            ? `phase1.common.actionSubtitles.APPROVE_NEXT.${stageCode}`
            : opt.value === 'RETURN_FOR_REVISION' && stageCode === 'TECHNICAL_LIAISON_REVIEW'
              ? 'phase1.common.actionSubtitles.RETURN_TO_DOCUMENT_COMPLETION'
              : opt.subtitleKey;
        return {
          value: opt.value,
          label: t(opt.labelKey),
          subtitle: subtitleKey ? t(subtitleKey) : undefined,
          tone: opt.tone ?? 'positive',
        };
      });
      return <DecisionCardGroup options={options} layout={field.layout} />;
    }
    if (field.control === 'select') {
      return (
        <Select
          allowClear={!field.required}
          placeholder={t('phase1.common.selectPlaceholder')}
          options={(field.options ?? []).map((opt) => ({
            value: opt.value,
            label: t(opt.labelKey),
          }))}
        />
      );
    }
    if (field.control === 'allocations') {
      const isUtilization = field.name === 'utilizationAllocations';
      return (
        <QuantityAllocationField
          fieldName={typeof field.name === 'string' ? field.name : ''}
          targetQuantity={watchedRequiredQuantity}
          testIdPrefix={typeof field.name === 'string' ? field.name : undefined}
          locationOptions={isUtilization ? utilizationLocationOptions : provinceOptions}
          locationPlaceholder={t(
            isUtilization
              ? 'phase1.step3.utilizationLocationPlaceholder'
              : 'phase1.step3.locationPlaceholder',
          )}
          {...(isUtilization
            ? {
                onCopyFromSource: handleCopyDepotToUtilization,
                copyFromSourceDisabled: !hasValidDepotToCopy,
                copyFromSourceLabel: t('phase1.step3.copyFromDepot'),
              }
            : {})}
        />
      );
    }
    if (field.control === 'number') {
      const isImpactPercent = field.name === 'operationalImpactPercent';
      const minVal = isImpactPercent && stage3ImpactRange ? stage3ImpactRange.min : field.min;
      const maxVal = isImpactPercent && stage3ImpactRange ? stage3ImpactRange.max : field.max;
      return (
        <InputNumber
          className="w-full"
          {...(minVal !== undefined ? { min: minVal } : {})}
          {...(maxVal !== undefined ? { max: maxVal } : {})}
          parser={(displayValue) => {
            const normalized = normalizeDigits(displayValue ?? '').replace(/[^\d.-]/g, '');
            return normalized ? Number(normalized) : ('' as unknown as number);
          }}
          placeholder={t('phase1.common.textPlaceholder')}
        />
      );
    }
    if (field.control === 'text') {
      return <Input disabled={disabled} placeholder={t('phase1.common.textPlaceholder')} />;
    }
    if (field.control === 'files') {
      return (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Upload
              multiple
              showUploadList={false}
              accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
              beforeUpload={handleBeforeUpload}
            >
              <Button icon={<UploadOutlined />}>{t('phase1.step7.uploadButton')}</Button>
            </Upload>
            <span className="text-[11.5px] text-text-muted">
              {t('phase1.step7.attachmentHint')}
            </span>
          </div>
          {attachments.length > 0 ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {attachments.map((att) => (
                <div key={att.fileId} className="sokan-file">
                  <div className="min-w-0 flex-1">
                    <b className="block truncate text-[12.5px] font-medium text-text-primary">
                      {att.fileName}
                    </b>
                    <small className="block text-[11px] text-text-muted">
                      {formatFileSize(att.fileSizeBytes)}
                    </small>
                  </div>
                  <Button
                    type="text"
                    size="small"
                    icon={<DownloadOutlined />}
                    aria-label={`${t('needRequests.downloadFile')} ${att.fileName}`}
                    onClick={() => handleDownloadLocalAttachment(att)}
                  />
                  <Button
                    type="text"
                    size="small"
                    danger
                    icon={<DeleteOutlined />}
                    aria-label={t('needRequests.close')}
                    onClick={() =>
                      setAttachments((prev) => prev.filter((item) => item.fileId !== att.fileId))
                    }
                  />
                </div>
              ))}
            </div>
          ) : null}
        </div>
      );
    }
    const isFinalOpinion = field.name === 'finalOpinion';
    return (
      <Input.TextArea
        rows={3}
        maxLength={4000}
        disabled={disabled}
        placeholder={
          isFinalOpinion && decisionMeta
            ? decisionMeta.opinionPlaceholder
            : t('phase1.common.textPlaceholder')
        }
      />
    );
  };

  const userInitial = user.fullName
    ? (user.fullName.trim().split(/\s+/).slice(-1)[0]?.charAt(0) ?? 'س')
    : 'س';

  return (
    <div className="space-y-5">
      {formError ? (
        <Alert
          type="error"
          showIcon
          title={formError.text}
          action={
            formError.status === 409 ? (
              <Button size="small" icon={<ReloadOutlined />} onClick={onRefreshDossier}>
                {t('phase1.common.refreshDossier')}
              </Button>
            ) : undefined
          }
        />
      ) : null}

      <Form form={form} layout="vertical" requiredMark>
        {sections.map((section) => {
          const isStructureDetailsSection = section.sectionKey === 'phase1.step4.sectionDetails';
          const sectionLocked = isStructureDetailsSection && structureSectionDisabled;

          return (
            <section
              key={section.sectionKey}
              aria-disabled={sectionLocked || undefined}
              className={`mb-4 rounded-[16px] border border-border-base bg-bg-subtle p-4 last:mb-0 sm:p-5 ${
                sectionLocked ? 'pointer-events-none opacity-55' : ''
              }`}
            >
              <h3 className="m-0 mb-3 text-[14.5px] font-semibold text-text-primary">
                {t(section.sectionKey)}
              </h3>

              <div className="space-y-3.5">
                {section.fields.map((field) => {
                  // On Stage 3, render requiredQuantity + depotAllocations + utilizationAllocations
                  // together inside one unified card with side-by-side desktop tables.
                  if (
                    isStage3 &&
                    (field.name === 'depotAllocations' || field.name === 'utilizationAllocations')
                  ) {
                    return null;
                  }

                  if (isStage3 && field.name === 'requiredQuantity') {
                    const depotField = section.fields.find((f) => f.name === 'depotAllocations');
                    const utilField = section.fields.find(
                      (f) => f.name === 'utilizationAllocations',
                    );
                    return (
                      <div
                        key="stage3-allocation-card"
                        style={{
                          borderColor: token.colorBorder,
                          backgroundColor: token.colorBgLayout,
                          borderWidth: 1,
                          borderStyle: 'solid',
                          borderRadius: token.borderRadiusLG,
                        }}
                        className="space-y-3 p-3.5 sm:p-4"
                      >
                        <div className="text-[13.5px] font-semibold text-text-primary">
                          {t('phase1.step3.complianceQ2')}
                        </div>

                        <div className="max-w-[260px]">
                          <Form.Item
                            name={field.name}
                            label={t(field.labelKey)}
                            required={!isRejectDecision}
                            {...(isRejectDecision
                              ? {}
                              : {
                                  rules: [{ required: true, message: t('validation.required') }],
                                })}
                            className="mb-0"
                          >
                            {renderControl(field)}
                          </Form.Item>
                        </div>

                        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                          {depotField ? (
                            <Form.Item
                              name={depotField.name}
                              label={t(depotField.labelKey)}
                              required={!isRejectDecision}
                              className="mb-0"
                            >
                              {renderControl(depotField)}
                            </Form.Item>
                          ) : null}

                          {utilField ? (
                            <Form.Item
                              name={utilField.name}
                              label={t(utilField.labelKey)}
                              required={!isRejectDecision}
                              className="mb-0"
                            >
                              {renderControl(utilField)}
                            </Form.Item>
                          ) : null}
                        </div>
                      </div>
                    );
                  }

                  const isImpactPercent = field.name === 'operationalImpactPercent';
                  const structureLocked =
                    structureSectionDisabled &&
                    typeof field.name === 'string' &&
                    STAGE4_SECTION_FIELDS.has(field.name);
                  const fieldRequired =
                    field.name === 'finalOpinion'
                      ? field.required
                      : field.required && !structureLocked && !isRejectDecision;
                  const fieldKey = Array.isArray(field.name) ? field.name.join('.') : field.name;
                  const fieldNode = (
                    <div key={fieldKey}>
                      <Form.Item
                        name={field.control === 'files' ? undefined : field.name}
                        label={resolveFieldLabel(field)}
                        required={fieldRequired}
                        {...(field.name === 'requiresStructure' ||
                        field.name === 'structureExistsInSystem'
                          ? { initialValue: 'YES' }
                          : {})}
                        extra={
                          isImpactPercent && stage3ImpactRange
                            ? t('phase1.step3.impactRangeHint', {
                                min: toFaDigits(stage3ImpactRange.min),
                                max: toFaDigits(stage3ImpactRange.max),
                              })
                            : undefined
                        }
                        {...(fieldRequired && field.control !== 'files'
                          ? {
                              rules: [
                                {
                                  required: true,
                                  ...(field.control === 'text' || field.control === 'textarea'
                                    ? { whitespace: true }
                                    : {}),
                                  message: t('validation.required'),
                                },
                              ],
                            }
                          : {})}
                        className="mb-0"
                      >
                        {renderControl(field, structureLocked)}
                      </Form.Item>
                    </div>
                  );

                  if (field.name === 'designedStructureSummary' && showNewStructureBanner) {
                    return (
                      <div key="new-structure-block" className="space-y-3.5">
                        <div
                          role="status"
                          className="flex items-start gap-3 overflow-hidden rounded-[14px] border"
                          style={{
                            borderColor: `color-mix(in srgb, ${token.colorWarning} 35%, ${token.colorBorder})`,
                            backgroundColor: `color-mix(in srgb, ${token.colorWarning} 10%, ${token.colorBgContainer})`,
                          }}
                        >
                          <span
                            aria-hidden
                            className="w-1.5 shrink-0 self-stretch"
                            style={{ backgroundColor: token.colorWarning }}
                          />
                          <div className="flex min-w-0 flex-1 items-start gap-3 py-3 pe-3.5">
                            <span
                              className="grid size-9 shrink-0 place-items-center rounded-full"
                              style={{
                                backgroundColor: `color-mix(in srgb, ${token.colorWarning} 18%, ${token.colorBgContainer})`,
                                color: token.colorWarning,
                              }}
                            >
                              <NodeIndexOutlined className="text-[16px]" aria-hidden />
                            </span>
                            <div className="min-w-0 leading-snug">
                              <div
                                className="text-[13.5px] font-semibold"
                                style={{ color: token.colorWarning }}
                              >
                                {t('phase1.step4.newStructureBanner')}
                              </div>
                              <p className="m-0 mt-1 text-[12.5px] text-text-secondary">
                                {t('phase1.step4.newStructureHint')}
                              </p>
                            </div>
                          </div>
                        </div>
                        {fieldNode}
                      </div>
                    );
                  }

                  return fieldNode;
                })}
              </div>
            </section>
          );
        })}
      </Form>

      <div
        className="sokan-actionbar no-print"
        role="region"
        aria-label={t('needRequests.colAction')}
      >
        <div className="me-auto flex items-center gap-2.5">
          <span className="grid size-[36px] shrink-0 place-items-center rounded-full bg-white text-[13px] font-semibold text-[#06122b]">
            {userInitial}
          </span>
          <div className="leading-tight">
            <b className="block text-[13px] font-semibold text-white">{user.fullName}</b>
            <small className="block text-[11px] text-white/70">{user.roleLabel}</small>
          </div>
        </div>

        <Button
          type="primary"
          size="large"
          danger={Boolean(activeDecisionValue) && decisionMeta?.tone === 'danger'}
          icon={<SafetyCertificateOutlined aria-hidden />}
          onClick={handleValidateAndOpenSign}
          style={
            activeDecisionValue && decisionMeta?.tone === 'positive'
              ? {
                  backgroundColor: token.colorSuccess,
                  borderColor: token.colorSuccess,
                  color: token.colorTextLightSolid,
                  minHeight: 48,
                  borderRadius: 14,
                  fontWeight: 600,
                }
              : activeDecisionValue && decisionMeta?.tone === 'warning'
                ? {
                    backgroundColor: token.colorWarning,
                    borderColor: token.colorWarning,
                    color: token.colorTextLightSolid,
                    minHeight: 48,
                    borderRadius: 14,
                    fontWeight: 600,
                  }
                : activeDecisionValue && decisionMeta?.tone === 'danger'
                  ? {
                      backgroundColor: token.colorError,
                      borderColor: token.colorError,
                      color: token.colorTextLightSolid,
                      minHeight: 48,
                      borderRadius: 14,
                      fontWeight: 600,
                    }
                  : {
                      minHeight: 48,
                      borderRadius: 14,
                      fontWeight: 600,
                    }
          }
          className={`inline-flex items-center gap-2 px-5 text-[14px] ${
            !activeDecisionValue ? 'sokan-btn-gold' : ''
          }`}
        >
          {decisionMeta?.ctaLabel ?? t(config.submitButtonKey)}
        </Button>
      </div>

      <SignatureModal
        open={signOpen}
        user={user}
        loading={mutation.isPending}
        decisionSummary={
          decisionMeta?.label
            ? {
                label: decisionMeta.label,
                destination: decisionMeta.destination,
                tone: decisionMeta.tone,
              }
            : undefined
        }
        onCancel={() => setSignOpen(false)}
        onConfirm={() => void handleConfirmSign()}
      />
    </div>
  );
}
