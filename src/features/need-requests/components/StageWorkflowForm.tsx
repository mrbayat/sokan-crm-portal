import {
  DeleteOutlined,
  DownloadOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import { Alert, App, Button, Form, Input, InputNumber, Select, Upload } from 'antd';
import type { UploadProps } from 'antd';
import type { NamePath } from 'antd/es/form/interface';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AuthUser } from '@/features/auth';
import { isHttpError } from '@/shared/api/problemDetails';
import { applyProblemDetailsToAntdForm } from '@/shared/forms/antdZod';
import { useSubmitStageActionMutation } from '../api/needRequestApi';
import type { NeedRequestAttachment, NeedRequestDossier } from '../schemas/needRequestSchemas';
import {
  STAGE_FORM_CONFIGS,
  STAGE_SCHEMA_BY_CODE,
  type ActionablePhase1StageCode,
  type StageFieldDef,
} from '../schemas/stageWorkflowSchemas';
import { formatFileSize, getStageMeta } from '../utils/needRequestFormatters';
import { SignatureModal } from './SignatureModal';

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
  const [form] = Form.useForm<Record<string, unknown>>();
  const [attachments, setAttachments] = useState<NeedRequestAttachment[]>([]);
  const [signOpen, setSignOpen] = useState(false);
  const [pendingPayload, setPendingPayload] = useState<Record<string, unknown> | null>(null);
  const [formError, setFormError] = useState<{ status?: number; text: string } | null>(null);

  const mutation = useSubmitStageActionMutation(dossier.id, stageCode);
  const config = STAGE_FORM_CONFIGS[stageCode];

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
    const candidate: Record<string, unknown> = {
      ...rawValues,
      lockVersion: dossier.lockVersion,
      ...(config.hasFileUpload ? { attachments } : {}),
    };

    const schema = STAGE_SCHEMA_BY_CODE[stageCode];
    const parsed = schema.safeParse(candidate);

    if (!parsed.success) {
      const errorMap = new Map<string, { name: NamePath; errors: string[] }>();
      for (const issue of parsed.error.issues) {
        const path = issue.path.map((p) => (typeof p === 'number' ? p : String(p))) as NamePath;
        const key = Array.isArray(path) ? path.join('.') : String(path);
        const translated = t(issue.message, { defaultValue: t('validation.required') });
        const existing = errorMap.get(key);
        if (existing) {
          existing.errors.push(translated);
        } else {
          errorMap.set(key, { name: path, errors: [translated] });
        }
      }
      form.setFields(Array.from(errorMap.values()));
      return;
    }

    // Clear prior errors on valid fields
    form.setFields(
      config.fields
        .filter((f) => f.control !== 'files')
        .map((f) => ({ name: f.name as NamePath, errors: [] })),
    );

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

  const renderControl = (field: StageFieldDef) => {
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
    if (field.control === 'number') {
      return (
        <InputNumber
          className="w-full"
          {...(field.min !== undefined ? { min: field.min } : {})}
          {...(field.max !== undefined ? { max: field.max } : {})}
          placeholder={t('phase1.common.textPlaceholder')}
        />
      );
    }
    if (field.control === 'text') {
      return <Input placeholder={t('phase1.common.textPlaceholder')} />;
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
    return (
      <Input.TextArea rows={3} maxLength={4000} placeholder={t('phase1.common.textPlaceholder')} />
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
        {sections.map((section) => (
          <section
            key={section.sectionKey}
            className="mb-4 rounded-[16px] border border-border-base bg-bg-subtle p-4 last:mb-0 sm:p-5"
          >
            <h3 className="m-0 mb-3 text-[14.5px] font-semibold text-text-primary">
              {t(section.sectionKey)}
            </h3>

            <div className="space-y-3.5">
              {section.fields.map((field) => (
                <Form.Item
                  key={Array.isArray(field.name) ? field.name.join('.') : field.name}
                  name={field.control === 'files' ? undefined : field.name}
                  label={t(field.labelKey)}
                  required={field.required}
                  className="mb-0"
                >
                  {renderControl(field)}
                </Form.Item>
              ))}
            </div>
          </section>
        ))}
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

        <button
          type="button"
          onClick={handleValidateAndOpenSign}
          className="sokan-btn-gold inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-[14px] px-5 text-[14px] font-semibold transition-all"
        >
          <SafetyCertificateOutlined aria-hidden />
          <span>{t(config.submitButtonKey)}</span>
        </button>
      </div>

      <SignatureModal
        open={signOpen}
        user={user}
        loading={mutation.isPending}
        onCancel={() => setSignOpen(false)}
        onConfirm={() => void handleConfirmSign()}
      />
    </div>
  );
}
