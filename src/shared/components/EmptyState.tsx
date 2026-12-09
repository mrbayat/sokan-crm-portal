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
    <div className="rounded-lg border border-border-base bg-bg-surface p-6 text-start text-text-primary">
      <Empty
        description={
          <div className="flex flex-col gap-1">
            <div className="font-medium text-text-primary">{title ?? t('empty.defaultTitle')}</div>
            <div className="text-text-secondary">
              {description ?? t('empty.defaultDescription')}
            </div>
          </div>
        }
      >
        {action}
      </Empty>
    </div>
  );
}
