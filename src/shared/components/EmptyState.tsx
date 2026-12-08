import { Empty } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

interface EmptyStateProps {
  title?: string | undefined;
  description?: string | undefined;
  action?: ReactNode | undefined;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  const { t } = useTranslation('common');

  return (
    <Empty
      description={
        <div>
          <div>{title ?? t('empty.defaultTitle')}</div>
          <div>{description ?? t('empty.defaultDescription')}</div>
        </div>
      }
    >
      {action}
    </Empty>
  );
}
