import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Card, Col, Row, Skeleton, Statistic, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { normalizeLocale } from '@/app/config/i18n';
import { JalaliDatePicker } from '@/shared/components/JalaliDatePicker';
import { PageHeader } from '@/shared/components/PageHeader';
import { formatCalendarDate } from '@/shared/utils/date';
import { healthQueryOptions } from '../api/dashboardApi';

export function DashboardPage() {
  const { t, i18n } = useTranslation('common');
  const locale = normalizeLocale(i18n.language);
  const [selectedDate, setSelectedDate] = useState<string | null>(() => new Date().toISOString());

  const healthQuery = useQuery(healthQueryOptions);

  return (
    <div>
      <PageHeader title={t('dashboard.title')} subtitle={t('dashboard.subtitle')} />

      <Row gutter={[16, 16]}>
        <Col xs={24} md={12} lg={8}>
          <Card>
            {healthQuery.isPending ? (
              <Skeleton active paragraph={{ rows: 1 }} />
            ) : healthQuery.isError ? (
              <Alert
                type="error"
                showIcon
                title={t('errors.network')}
                action={
                  <Button size="small" onClick={() => void healthQuery.refetch()}>
                    {t('errors.retry')}
                  </Button>
                }
              />
            ) : (
              <Statistic
                title={t('dashboard.serverStatus')}
                value={
                  healthQuery.data.status === 'ok'
                    ? t('dashboard.statusHealthy')
                    : healthQuery.data.status
                }
              />
            )}
          </Card>
        </Col>

        <Col xs={24} md={12} lg={8}>
          <Card>
            <Statistic
              title={t('dashboard.currentDate')}
              value={formatCalendarDate(new Date(), locale)}
            />
          </Card>
        </Col>

        <Col xs={24} md={24} lg={8}>
          <Card>
            <Typography.Text type="secondary" style={{ display: 'block', marginBlockEnd: 8 }}>
              {t('dashboard.sampleDatePicker')}
            </Typography.Text>
            <JalaliDatePicker
              value={selectedDate}
              onChange={setSelectedDate}
              style={{ width: '100%' }}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
