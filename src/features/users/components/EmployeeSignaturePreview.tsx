import { DeleteOutlined, DownloadOutlined } from '@ant-design/icons';
import { Button, Spin } from 'antd';
import { useTranslation } from 'react-i18next';
import { useFileDownloadLinkQuery, useFileMetadataQuery } from '@/shared/api/filesApi';

export interface EmployeeSignaturePreviewProps {
  fileId: string;
  onRemove?: (() => void) | undefined;
  disabled?: boolean | undefined;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function EmployeeSignaturePreview({
  fileId,
  onRemove,
  disabled = false,
}: EmployeeSignaturePreviewProps) {
  const { t } = useTranslation('common');
  const metadataQuery = useFileMetadataQuery(fileId);
  const linkQuery = useFileDownloadLinkQuery(fileId);

  if (linkQuery.isLoading || metadataQuery.isLoading) {
    return (
      <div className="flex items-center justify-center rounded-[10px] border border-border-base bg-bg-surface py-4">
        <Spin size="small" />
      </div>
    );
  }

  const downloadUrl = linkQuery.data?.url;
  const metadata = metadataQuery.data;

  if (!downloadUrl) {
    return null;
  }

  return (
    <div className="flex items-center gap-3 rounded-[10px] border border-border-base bg-bg-surface px-3 py-2.5">
      <img
        src={downloadUrl}
        alt={t('users.registration.signaturePreviewAlt')}
        className="h-14 w-auto max-w-[160px] rounded bg-white object-contain p-1"
      />
      <div className="min-w-0 flex-1">
        {metadata ? (
          <>
            <div className="truncate text-[12.5px] font-medium text-text-primary">
              {metadata.name}
            </div>
            <div className="text-[11.5px] text-text-secondary" dir="ltr">
              {formatBytes(metadata.sizeBytes)}
            </div>
          </>
        ) : null}
      </div>
      <div className="flex items-center gap-1">
        <Button
          type="default"
          size="small"
          icon={<DownloadOutlined />}
          href={downloadUrl}
          target="_blank"
          rel="noopener noreferrer"
          download={metadata?.name}
        >
          {t('users.management.downloadSignature')}
        </Button>
        {onRemove ? (
          <Button
            type="text"
            size="small"
            danger
            icon={<DeleteOutlined />}
            aria-label={t('users.registration.removeSignature')}
            onClick={onRemove}
            disabled={disabled}
          />
        ) : null}
      </div>
    </div>
  );
}
