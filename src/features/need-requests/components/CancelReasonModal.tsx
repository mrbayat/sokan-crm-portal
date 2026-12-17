import { App, Button, Input, Modal } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cancelNeedRequestInputSchema } from '../schemas/needRequestSchemas';

export interface CancelReasonModalProps {
  open: boolean;
  title: string;
  confirmLabel: string;
  loading?: boolean | undefined;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}

export function CancelReasonModal({
  open,
  title,
  confirmLabel,
  loading = false,
  onClose,
  onSubmit,
}: CancelReasonModalProps) {
  const { t } = useTranslation('common');
  const { message } = App.useApp();
  const [reason, setReason] = useState('');

  const handleClose = () => {
    setReason('');
    onClose();
  };

  const handleSubmit = () => {
    const parsed = cancelNeedRequestInputSchema.safeParse({ reason });
    if (!parsed.success) {
      const key = parsed.error.issues[0]?.message ?? 'validation.invalid';
      message.error(t(key));
      return;
    }
    onSubmit(parsed.data.reason);
    setReason('');
  };

  return (
    <Modal
      open={open}
      title={title}
      onCancel={handleClose}
      footer={
        <div className="flex justify-end gap-2">
          <Button onClick={handleClose}>{t('wizard.cancel')}</Button>
          <Button type="primary" danger loading={loading} onClick={handleSubmit}>
            {confirmLabel}
          </Button>
        </div>
      }
      destroyOnHidden
    >
      <label className="mb-1.5 block text-[13px] text-text-secondary" htmlFor="cancel-reason">
        {t('needRequests.cancelReasonLabel')}
      </label>
      <Input.TextArea
        id="cancel-reason"
        value={reason}
        maxLength={2000}
        rows={4}
        placeholder={t('needRequests.cancelReasonPlaceholder')}
        onChange={(event) => setReason(event.target.value)}
      />
    </Modal>
  );
}
