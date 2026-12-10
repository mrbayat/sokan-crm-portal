import {
  CheckCircleOutlined,
  CopyOutlined,
  PlusOutlined,
  RollbackOutlined,
  SyncOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Card, Progress, Spin, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { sessionQueryOptions } from '@/features/auth';
import {
  canUserActOnDossier,
  DOMESTIC_SUPPLIER_LABELS,
  formatRial,
  getJalaliIntervalInfo,
  getStageMeta,
  isTerminalStage,
  needRequestsListQueryOptions,
  PURCHASE_TYPE_LABELS,
  toFaDigits,
  URGENCY_LABELS,
  type NeedRequestDossier,
} from '@/features/need-requests';

type KpiFilter = 'ALL' | 'MY_ACTION' | 'RETURNED_OR_OVERDUE' | 'IN_PROGRESS' | 'COMPLETED';

export function CartablePage() {
  const { t } = useTranslation('common');
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [kpiFilter, setKpiFilter] = useState<KpiFilter>('ALL');

  const sessionQuery = useQuery(sessionQueryOptions);
  const listQuery = useQuery(needRequestsListQueryOptions);
  const user = sessionQuery.data ?? null;
  const dossiers = useMemo(() => listQuery.data ?? [], [listQuery.data]);

  const counts = useMemo(() => {
    const myAction = dossiers.filter((d) => canUserActOnDossier(d, user).allowed).length;
    const returnedOrOverdue = dossiers.filter(
      (d) => d.status === 'RETURNED' || d.reviewDeadline.isOverdue,
    ).length;
    const inProgress = dossiers.filter(
      (d) => d.status === 'IN_PROGRESS' && !canUserActOnDossier(d, user).allowed,
    ).length;
    const completed = dossiers.filter((d) => isTerminalStage(d.currentStage)).length;
    return { myAction, returnedOrOverdue, inProgress, completed };
  }, [dossiers, user]);

  const filtered = useMemo(() => {
    return dossiers.filter((d) => {
      if (kpiFilter === 'MY_ACTION') return canUserActOnDossier(d, user).allowed;
      if (kpiFilter === 'RETURNED_OR_OVERDUE') {
        return d.status === 'RETURNED' || d.reviewDeadline.isOverdue;
      }
      if (kpiFilter === 'IN_PROGRESS') {
        return d.status === 'IN_PROGRESS' && !canUserActOnDossier(d, user).allowed;
      }
      if (kpiFilter === 'COMPLETED') return isTerminalStage(d.currentStage);
      return true;
    });
  }, [dossiers, kpiFilter, user]);

  const handleCopyCode = (code: string) => {
    void navigator.clipboard?.writeText(code).catch(() => undefined);
    message.success(t('needRequests.copiedToast', { code }));
  };

  const columns: ColumnsType<NeedRequestDossier> = [
    {
      title: t('needRequests.colTrackingCode'),
      dataIndex: 'trackingCode',
      key: 'trackingCode',
      width: 210,
      render: (code: string) => (
        <Button
          size="small"
          type="text"
          icon={<CopyOutlined />}
          onClick={() => handleCopyCode(code)}
          className="rounded-md bg-bg-hover px-2 font-mono text-xs font-bold text-brand"
        >
          <span dir="ltr">{code}</span>
        </Button>
      ),
    },
    {
      title: t('needRequests.colSubject'),
      dataIndex: 'title',
      key: 'title',
      width: 290,
      render: (title: string, record) => (
        <div className="space-y-1.5">
          <div className="font-bold text-text-primary">{title}</div>
          <div className="flex flex-wrap gap-1">
            <Tag color={record.purchaseType === 'FOREIGN' ? 'purple' : 'blue'}>
              {PURCHASE_TYPE_LABELS[record.purchaseType]}
            </Tag>
            <Tag>
              {record.domesticSupplierType
                ? DOMESTIC_SUPPLIER_LABELS[record.domesticSupplierType]
                : '—'}
            </Tag>
          </div>
        </div>
      ),
    },
    {
      title: t('needRequests.colUnitDomain'),
      key: 'unitDomain',
      width: 150,
      render: (_, record) => (
        <div className="space-y-1">
          <div className="font-bold text-text-primary">{record.applicantUnitId}</div>
          <Tag>{record.requestDomainId}</Tag>
        </div>
      ),
    },
    {
      title: t('needRequests.colStage'),
      key: 'stage',
      width: 195,
      render: (_, record) => {
        const meta = getStageMeta(record.currentStage);
        const pct = isTerminalStage(record.currentStage) ? 100 : Math.round((meta.num / 9) * 100);
        return (
          <div className="space-y-1">
            <div className="text-xs font-bold text-text-primary">{meta.title}</div>
            <div className="text-[11px] text-text-secondary">
              گام {toFaDigits(Math.min(meta.num, 9))} از ۹
            </div>
            <Progress percent={pct} showInfo={false} size="small" />
          </div>
        );
      },
    },
    {
      title: t('needRequests.colDateCost'),
      key: 'dateCost',
      width: 215,
      render: (_, record) => {
        const interval = getJalaliIntervalInfo(record.requiredDate);
        return (
          <div className="space-y-0.5 tabular-nums">
            <div className="text-xs text-text-secondary">
              <span dir="ltr">{record.requiredDate}</span> ({interval.text})
            </div>
            <div className="text-xs font-bold text-text-primary">
              {record.estimatedCostRial > 0
                ? `${formatRial(record.estimatedCostRial)} ریال`
                : 'تعیین نشده'}
            </div>
          </div>
        );
      },
    },
    {
      title: t('needRequests.colUrgencyDeadline'),
      key: 'urgencyDeadline',
      width: 175,
      render: (_, record) => (
        <div className="flex flex-col items-start gap-1">
          <Tag
            color={
              record.urgency === 'URGENT'
                ? 'error'
                : record.urgency === 'IMPORTANT'
                  ? 'warning'
                  : 'blue'
            }
          >
            {URGENCY_LABELS[record.urgency]}
          </Tag>
          <Tag color={record.reviewDeadline.isOverdue ? 'error' : 'success'}>
            {record.reviewDeadline.label}
          </Tag>
        </div>
      ),
    },
    {
      title: t('needRequests.colAction'),
      key: 'action',
      align: 'end',
      width: 145,
      render: (_, record) => {
        const perm = canUserActOnDossier(record, user);
        return (
          <Button
            size="small"
            type={perm.allowed ? 'primary' : 'default'}
            onClick={() => void navigate(`/need-requests/${record.id}`)}
          >
            {perm.allowed ? t('needRequests.actOnDossier') : t('needRequests.viewDossier')}
          </Button>
        );
      },
    },
  ];

  const kpiCards: {
    key: Exclude<KpiFilter, 'ALL'>;
    label: string;
    value: number;
    icon: React.ReactNode;
    accentClass: string;
  }[] = [
    {
      key: 'MY_ACTION',
      label: t('needRequests.kpiMyAction'),
      value: counts.myAction,
      icon: <ThunderboltOutlined />,
      accentClass: 'bg-bg-hover text-brand',
    },
    {
      key: 'RETURNED_OR_OVERDUE',
      label: t('needRequests.kpiReturnedOverdue'),
      value: counts.returnedOrOverdue,
      icon: <RollbackOutlined />,
      accentClass: 'bg-amber-50 text-warning dark:bg-amber-950/60',
    },
    {
      key: 'IN_PROGRESS',
      label: t('needRequests.kpiInProgress'),
      value: counts.inProgress,
      icon: <SyncOutlined />,
      accentClass: 'bg-bg-subtle text-text-secondary',
    },
    {
      key: 'COMPLETED',
      label: t('needRequests.kpiCompleted'),
      value: counts.completed,
      icon: <CheckCircleOutlined />,
      accentClass: 'bg-emerald-50 text-success dark:bg-emerald-950/60',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Typography.Title level={4} className="m-0">
            {t('needRequests.cartableTitle')}
          </Typography.Title>
          <Typography.Text type="secondary" className="text-xs">
            {t('needRequests.activeRole')}: <strong>{user?.roleLabel ?? '—'}</strong>
          </Typography.Text>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user?.roleCode === 'ROLE_APPLICANT_UNIT' ? (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => void navigate('/need-requests/new')}
            >
              {t('needRequests.newRequestBtn')}
            </Button>
          ) : null}
          {kpiFilter !== 'ALL' ? (
            <Button onClick={() => setKpiFilter('ALL')}>
              {t('needRequests.showAllBtn', { count: toFaDigits(dossiers.length) })}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((item) => {
          const isActive = kpiFilter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setKpiFilter(isActive ? 'ALL' : item.key)}
              className={`flex items-center justify-between gap-3 rounded-[10px] border-[1.5px] px-[18px] py-[15px] text-start shadow-xs transition-colors ${
                isActive
                  ? 'border-brand bg-bg-hover'
                  : 'border-border-base bg-bg-surface hover:border-brand/50'
              }`}
            >
              <div>
                <div className="text-xs font-semibold text-text-secondary">{item.label}</div>
                <div className="mt-0.5 text-2xl font-extrabold tabular-nums text-text-primary">
                  {toFaDigits(item.value)}
                </div>
              </div>
              <div
                className={`grid size-[42px] shrink-0 place-items-center rounded-[11px] text-lg ${item.accentClass}`}
              >
                {item.icon}
              </div>
            </button>
          );
        })}
      </div>

      <Card variant="outlined" styles={{ body: { padding: 0 } }}>
        {listQuery.isPending ? (
          <div className="flex justify-center py-12">
            <Spin />
          </div>
        ) : (
          <Table<NeedRequestDossier>
            rowKey="id"
            columns={columns}
            dataSource={filtered}
            pagination={false}
            scroll={{ x: 'max-content' }}
          />
        )}
      </Card>
    </div>
  );
}
