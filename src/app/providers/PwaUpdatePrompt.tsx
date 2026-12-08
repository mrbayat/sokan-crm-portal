import { App, Button } from 'antd';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useRegisterSW } from 'virtual:pwa-register/react';

export function PwaUpdatePrompt() {
  const { t } = useTranslation('common');
  const { notification } = App.useApp();
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    if (!needRefresh) {
      return;
    }

    const key = 'pwa-update-prompt';
    notification.info({
      key,
      title: t('app.pwaUpdateTitle'),
      description: t('app.pwaUpdateDescription'),
      duration: 0,
      btn: (
        <Button
          type="primary"
          size="small"
          onClick={() => {
            void updateServiceWorker(true);
            notification.destroy(key);
          }}
        >
          {t('app.pwaUpdateAction')}
        </Button>
      ),
    });
  }, [needRefresh, notification, t, updateServiceWorker]);

  return null;
}
