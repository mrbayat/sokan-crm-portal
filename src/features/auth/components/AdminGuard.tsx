import { useQuery } from '@tanstack/react-query';
import { Button, Flex, Result, Spin } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { sessionQueryOptions } from '../api/authApi';
import { isAdminUser } from '../schemas/authSchemas';

export interface AdminGuardProps {
  children: ReactNode;
}

export function AdminGuard({ children }: AdminGuardProps) {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const { data: user, isPending } = useQuery(sessionQueryOptions);

  if (isPending) {
    return (
      <Flex justify="center" align="center" style={{ minHeight: '40dvh' }}>
        <Spin size="large" />
      </Flex>
    );
  }

  if (!isAdminUser(user)) {
    return (
      <Result
        status="403"
        title="403"
        subTitle={t('auth.adminOnlyForbidden')}
        extra={
          <Button type="primary" onClick={() => void navigate('/', { replace: true })}>
            {t('errors.backHome')}
          </Button>
        }
      />
    );
  }

  return <>{children}</>;
}
