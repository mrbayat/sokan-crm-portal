import { SafetyCertificateOutlined } from '@ant-design/icons';
import { Button, Modal, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { getSignatureForActor, type AuthUser } from '@/features/auth';

interface SignatureModalProps {
  open: boolean;
  user: AuthUser;
  loading?: boolean | undefined;
  onCancel: () => void;
  onConfirm: () => void;
}

export function SignatureModal({
  open,
  user,
  loading = false,
  onCancel,
  onConfirm,
}: SignatureModalProps) {
  const { t } = useTranslation('common');
  const signatureUrl = getSignatureForActor(user);

  return (
    <Modal
      open={open}
      centered
      destroyOnHidden
      title={t('needRequests.signModalTitle')}
      onCancel={onCancel}
      footer={[
        <Button key="cancel" onClick={onCancel} disabled={loading}>
          {t('needRequests.cancel')}
        </Button>,
        <Button
          key="confirm"
          type="primary"
          className="bg-success"
          icon={<SafetyCertificateOutlined />}
          loading={loading}
          onClick={onConfirm}
        >
          {t('needRequests.signModalConfirm')}
        </Button>,
      ]}
    >
      <div className="space-y-3 py-1">
        <Typography.Text strong className="block text-xs">
          {t('needRequests.signModalPreviewLabel')}
        </Typography.Text>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-200 bg-gradient-to-br from-blue-50/70 to-bg-surface p-4 dark:border-blue-900 dark:from-blue-950/40">
          <div className="space-y-0.5">
            <div className="text-sm font-extrabold text-text-primary">{user.fullName}</div>
            <div className="text-xs text-text-secondary">
              {user.rankAndTitle ? `${user.rankAndTitle} — ` : ''}
              {user.roleLabel}
            </div>
            <div className="text-[11.5px] text-text-secondary">{user.organizationUnit}</div>
          </div>

          <div className="flex min-w-[138px] flex-col items-center rounded-lg border border-blue-200 bg-white px-2.5 py-1.5">
            <img
              src={signatureUrl}
              alt={user.fullName}
              className="block h-[46px] w-[124px] object-contain"
            />
            <span className="mt-0.5 text-[9.5px] font-semibold text-slate-500">
              تصویر امضای فرد
            </span>
          </div>
        </div>
      </div>
    </Modal>
  );
}
