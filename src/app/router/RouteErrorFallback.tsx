import { Button, Result } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate, useRouteError } from 'react-router';

export function RouteErrorFallback() {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const error = useRouteError();

  if (import.meta.env.DEV && error) {
    console.error('Route error:', error);
  }

  return (
    <Result
      status="error"
      title={t('errors.unexpectedTitle')}
      subTitle={t('errors.unexpectedDescription')}
      extra={
        <Button type="primary" onClick={() => void navigate('/')}>
          {t('errors.backHome')}
        </Button>
      }
    />
  );
}
