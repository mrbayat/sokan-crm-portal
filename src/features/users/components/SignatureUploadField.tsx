import { CloudUploadOutlined, DeleteOutlined } from '@ant-design/icons';
import { App, Button, Upload } from 'antd';
import type { UploadProps } from 'antd';
import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  USER_SIGNATURE_ACCEPT,
  USER_SIGNATURE_MAX_BYTES,
  USER_SIGNATURE_MIN_BYTES,
} from '../schemas/userRegistrationSchemas';

export interface SignatureUploadFieldProps {
  value?: File | undefined;
  onChange?: ((file: File | undefined) => void) | undefined;
  disabled?: boolean | undefined;
}

export function SignatureUploadField({ value, onChange, disabled }: SignatureUploadFieldProps) {
  const { t } = useTranslation('common');
  const { message } = App.useApp();

  const previewUrl = useMemo(() => (value ? URL.createObjectURL(value) : null), [value]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleBeforeUpload: UploadProps['beforeUpload'] = (file) => {
    const mimeOk =
      file.type === 'image/png' || file.type === 'image/jpeg' || file.type === 'image/webp';
    if (!mimeOk) {
      message.error(t('users.registration.signatureInvalidType'));
      return Upload.LIST_IGNORE;
    }
    if (file.size < USER_SIGNATURE_MIN_BYTES) {
      message.error(t('users.registration.signatureTooSmall'));
      return Upload.LIST_IGNORE;
    }
    if (file.size > USER_SIGNATURE_MAX_BYTES) {
      message.error(t('users.registration.signatureTooLarge'));
      return Upload.LIST_IGNORE;
    }
    onChange?.(file);
    return false;
  };

  return (
    <div>
      {value && previewUrl ? (
        <div className="flex items-center gap-3 rounded-[12px] border border-border-base bg-bg-surface px-3 py-2.5">
          <img
            src={previewUrl}
            alt={t('users.registration.signaturePreviewAlt')}
            className="h-14 w-auto max-w-[180px] object-contain"
          />
          <div className="min-w-0 flex-1 truncate text-[12px] text-text-secondary">
            {value.name}
          </div>
          <Button
            type="text"
            danger
            icon={<DeleteOutlined />}
            aria-label={t('users.registration.removeSignature')}
            onClick={() => onChange?.(undefined)}
            disabled={Boolean(disabled)}
          />
        </div>
      ) : (
        <Upload.Dragger
          accept={USER_SIGNATURE_ACCEPT}
          maxCount={1}
          showUploadList={false}
          beforeUpload={handleBeforeUpload}
          disabled={Boolean(disabled)}
        >
          <p className="ant-upload-drag-icon">
            <CloudUploadOutlined />
          </p>
          <p className="ant-upload-text">{t('users.registration.signatureUploadText')}</p>
          <p className="ant-upload-hint">{t('users.registration.signatureUploadHint')}</p>
        </Upload.Dragger>
      )}
    </div>
  );
}
