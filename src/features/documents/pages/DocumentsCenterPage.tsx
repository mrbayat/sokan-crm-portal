import { DownloadOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Card, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  DOCUMENT_TYPE_OPTIONS,
  formatFileSize,
  needRequestsListQueryOptions,
  toFaDigits,
  type NeedRequestAttachment,
} from '@/features/need-requests';

interface DocumentRow extends NeedRequestAttachment {
  dossierTrackingCode: string;
  dossierTitle: string;
}

export function DocumentsCenterPage() {
  const { t } = useTranslation('common');
  const { message } = App.useApp();
  const listQuery = useQuery(needRequestsListQueryOptions);

  const rows: DocumentRow[] = useMemo(() => {
    return (listQuery.data ?? []).flatMap((d) =>
      d.attachments.map((att) => ({
        ...att,
        dossierTrackingCode: d.trackingCode,
        dossierTitle: d.title,
      })),
    );
  }, [listQuery.data]);

  const docTypeLabel = (code: string) =>
    DOCUMENT_TYPE_OPTIONS.find((o) => o.value === code)?.label ?? code;

  const handleDownload = (row: DocumentRow) => {
    const blob = new Blob(
      [`سامانه سکان\nپرونده: ${row.dossierTrackingCode}\nفایل: ${row.fileName}`],
      {
        type: 'application/octet-stream',
      },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = row.fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    message.info(`دریافت فایل «${row.fileName}» آغاز شد.`);
  };

  const columns: ColumnsType<DocumentRow> = [
    {
      title: 'نام فایل',
      dataIndex: 'fileName',
      key: 'fileName',
      render: (name: string) => <span className="font-bold">{name}</span>,
    },
    {
      title: 'شماره پرونده',
      dataIndex: 'dossierTrackingCode',
      key: 'dossierTrackingCode',
      render: (code: string) => (
        <span className="font-mono text-xs text-brand" dir="ltr">
          {code}
        </span>
      ),
    },
    {
      title: 'نوع مدرک',
      dataIndex: 'documentType',
      key: 'documentType',
      render: (docType: string) => <Tag color="blue">{docTypeLabel(docType)}</Tag>,
    },
    {
      title: 'حجم و نسخه',
      key: 'sizeVersion',
      render: (_, row) => `${formatFileSize(row.fileSizeBytes)} · v${toFaDigits(row.version)}`,
    },
    {
      title: t('needRequests.colAction'),
      key: 'action',
      align: 'end',
      render: (_, row) => (
        <Button size="small" icon={<DownloadOutlined />} onClick={() => handleDownload(row)}>
          {t('needRequests.downloadFile')}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <Typography.Title level={4} className="m-0">
          {t('needRequests.docsCenterTitle')}
        </Typography.Title>
        <Typography.Text type="secondary" className="text-xs">
          {t('needRequests.docsCenterSubtitle')}
        </Typography.Text>
      </div>

      <Card variant="outlined" styles={{ body: { padding: 0 } }}>
        <Table<DocumentRow>
          rowKey={(r) => `${r.dossierTrackingCode}-${r.fileId}`}
          loading={listQuery.isPending}
          columns={columns}
          dataSource={rows}
          pagination={false}
          scroll={{ x: 'max-content' }}
        />
      </Card>
    </div>
  );
}
