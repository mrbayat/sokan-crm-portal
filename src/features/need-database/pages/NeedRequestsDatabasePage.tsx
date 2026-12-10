import { SearchOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Input, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import {
  formatRial,
  getStageMeta,
  needRequestsListQueryOptions,
  PURCHASE_TYPE_LABELS,
  type NeedRequestDossier,
} from '@/features/need-requests';

export function NeedRequestsDatabasePage() {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const listQuery = useQuery(needRequestsListQueryOptions);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = listQuery.data ?? [];
    if (!q) return rows;
    return rows.filter(
      (d) =>
        d.trackingCode.toLowerCase().includes(q) ||
        d.title.toLowerCase().includes(q) ||
        d.applicantUnitId.toLowerCase().includes(q),
    );
  }, [listQuery.data, search]);

  const columns: ColumnsType<NeedRequestDossier> = [
    {
      title: t('needRequests.colTrackingCode'),
      dataIndex: 'trackingCode',
      key: 'trackingCode',
      render: (code: string) => (
        <span className="font-mono text-xs font-bold text-brand" dir="ltr">
          {code}
        </span>
      ),
    },
    {
      title: t('needRequests.colSubject'),
      dataIndex: 'title',
      key: 'title',
    },
    {
      title: 'نوع خرید',
      dataIndex: 'purchaseType',
      key: 'purchaseType',
      render: (v: NeedRequestDossier['purchaseType']) => (
        <Tag color={v === 'FOREIGN' ? 'purple' : 'blue'}>{PURCHASE_TYPE_LABELS[v]}</Tag>
      ),
    },
    {
      title: t('needRequests.colStage'),
      dataIndex: 'currentStage',
      key: 'currentStage',
      render: (stage: NeedRequestDossier['currentStage']) => getStageMeta(stage).title,
    },
    {
      title: 'برآورد کل (ریال)',
      dataIndex: 'estimatedCostRial',
      key: 'estimatedCostRial',
      render: (cost: number) => `${formatRial(cost)} ریال`,
    },
    {
      title: t('needRequests.colAction'),
      key: 'action',
      align: 'end',
      render: (_, record) => (
        <Button size="small" onClick={() => void navigate(`/need-requests/${record.id}`)}>
          {t('needRequests.viewDossier')}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Typography.Title level={4} className="m-0">
            {t('needRequests.databaseTitle')}
          </Typography.Title>
          <Typography.Text type="secondary" className="text-xs">
            {t('needRequests.databaseSubtitle')}
          </Typography.Text>
        </div>

        <Input
          allowClear
          className="w-full sm:w-72"
          prefix={<SearchOutlined />}
          placeholder={t('needRequests.databaseSearchPlaceholder')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Card variant="outlined" styles={{ body: { padding: 0 } }}>
        <Table<NeedRequestDossier>
          rowKey="id"
          loading={listQuery.isPending}
          columns={columns}
          dataSource={filtered}
          pagination={false}
          scroll={{ x: 'max-content' }}
        />
      </Card>
    </div>
  );
}
