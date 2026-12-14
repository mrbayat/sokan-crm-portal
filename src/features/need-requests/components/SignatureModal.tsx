import { useState } from 'react';
import { CloseOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { Button, Modal, Tag, theme } from 'antd';
import { useTranslation } from 'react-i18next';
import { getSignatureForActor, type AuthUser } from '@/features/auth';

export interface SignatureDecisionSummary {
  label: string;
  destination?: string | undefined;
  tone: 'positive' | 'warning' | 'danger';
}

interface SignatureModalProps {
  open: boolean;
  user: AuthUser;
  loading?: boolean | undefined;
  decisionSummary?: SignatureDecisionSummary | undefined;
  onCancel: () => void;
  onConfirm: () => void;
}

export function SignatureModal({
  open,
  user,
  loading = false,
  decisionSummary,
  onCancel,
  onConfirm,
}: SignatureModalProps) {
  const { t } = useTranslation('common');
  const { token } = theme.useToken();
  const signatureUrl = getSignatureForActor(user);
  const [signatureApplied, setSignatureApplied] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setSignatureApplied(false);
    }
  }

  const summaryColor =
    decisionSummary?.tone === 'danger'
      ? 'error'
      : decisionSummary?.tone === 'warning'
        ? 'warning'
        : 'success';

  const summaryBorder =
    decisionSummary?.tone === 'danger'
      ? token.colorErrorBorder
      : decisionSummary?.tone === 'warning'
        ? token.colorWarningBorder
        : token.colorSuccessBorder;

  const summaryBg =
    decisionSummary?.tone === 'danger'
      ? token.colorErrorBg
      : decisionSummary?.tone === 'warning'
        ? token.colorWarningBg
        : token.colorSuccessBg;

  const canSubmit = signatureApplied && !loading;

  return (
    <Modal
      open={open}
      centered
      destroyOnHidden
      closable={false}
      width={560}
      onCancel={onCancel}
      footer={null}
      styles={{
        body: { padding: 0 },
        container: {
          padding: 0,
          borderRadius: 22,
          overflow: 'hidden',
          border: '1px solid var(--app-border-base)',
          background: 'var(--app-bg-surface)',
        },
      }}
    >
      <div
        className="flex items-center justify-between gap-3 px-6 py-4 text-white"
        style={{ background: 'linear-gradient(120deg, #06122b, #0f2b66)' }}
      >
        <h2 className="m-0 flex items-center gap-2.5 text-[17px] font-semibold text-white">
          <SafetyCertificateOutlined className="text-[#e7c96b]" aria-hidden />
          <span>{t('needRequests.signModalTitle')}</span>
        </h2>
        <button
          type="button"
          disabled={loading}
          onClick={onCancel}
          aria-label={t('needRequests.close')}
          className="grid size-9 cursor-pointer place-items-center rounded-[10px] border border-white/25 bg-transparent text-white transition-colors hover:bg-white/10"
        >
          <CloseOutlined />
        </button>
      </div>

      <div className="space-y-4 p-6">
        {decisionSummary ? (
          <div
            style={{
              backgroundColor: summaryBg,
              borderColor: summaryBorder,
              borderWidth: 1,
              borderStyle: 'solid',
              borderRadius: token.borderRadiusLG,
            }}
            className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
          >
            <div className="min-w-0 flex-1">
              <div style={{ color: token.colorTextSecondary }} className="text-[11px]">
                {t('phase1.signDecisionLabel')}
              </div>
              <div style={{ color: token.colorText }} className="text-[13px] font-semibold">
                {decisionSummary.label}
              </div>
            </div>
            {decisionSummary.destination ? (
              <Tag color={summaryColor} className="m-0">
                {decisionSummary.destination}
              </Tag>
            ) : null}
          </div>
        ) : null}

        <div className="text-[12.5px] font-semibold text-text-secondary">
          {t('needRequests.signModalPreviewLabel')}
        </div>

        <div className="flex flex-wrap items-center gap-4 rounded-[18px] border border-border-base bg-bg-subtle p-4">
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="text-[15px] font-bold text-text-primary">{user.fullName}</div>
            <div className="text-[12.5px] text-text-secondary">
              {user.rankAndTitle ? `${user.rankAndTitle} — ` : ''}
              {user.roleLabel}
            </div>
            <div className="text-[11.5px] text-text-muted">{user.organizationUnit}</div>
          </div>

          {signatureApplied ? (
            <div className="flex w-[138px] shrink-0 flex-col items-center rounded-[12px] border border-primary-border bg-white px-1.5 py-1.5">
              <div className="flex h-[52px] w-full items-center justify-center overflow-hidden">
                <img
                  src={signatureUrl}
                  alt={user.fullName}
                  className="block h-[70px] w-[168px] max-w-none origin-center scale-[1.35] object-contain"
                />
              </div>
              <span className="mt-0.5 text-[9.5px] font-semibold text-slate-500">
                {t('needRequests.signPadApplied')}
              </span>
            </div>
          ) : (
            <button
              type="button"
              disabled={loading}
              onClick={() => setSignatureApplied(true)}
              className="flex h-[78px] w-[138px] shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-[12px] border border-dashed border-primary-border bg-white px-2 text-center transition-colors hover:bg-primary-bg disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="text-[11px] font-semibold leading-snug text-primary">
                {t('needRequests.signPadHint')}
              </span>
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2.5 border-t border-border-subtle bg-bg-subtle px-6 py-3.5">
        <Button onClick={onCancel} disabled={loading} className="min-h-[42px] rounded-[12px]">
          {t('needRequests.cancel')}
        </Button>
        <button
          type="button"
          disabled={!canSubmit}
          onClick={onConfirm}
          className="sokan-btn-gold inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[12px] px-5 text-[13.5px] font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span>{t('needRequests.signModalConfirm')}</span>
        </button>
      </div>
    </Modal>
  );
}
