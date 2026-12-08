import { GlobalOutlined, MoonOutlined, SunOutlined } from '@ant-design/icons';
import { Button, Card, Space } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './AuthLayout.module.css';

interface AuthLayoutProps {
  children: ReactNode;
  themeMode: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function AuthLayout({ children, themeMode, onToggleTheme }: AuthLayoutProps) {
  const { t, i18n } = useTranslation('common');
  const isRtl = !i18n.language.startsWith('en');

  return (
    <div className={styles.authWrapper}>
      <div className={styles.topBar}>
        <Space size="small">
          <Button
            type="text"
            icon={<GlobalOutlined />}
            aria-label={t('nav.switchLanguage')}
            onClick={() => void i18n.changeLanguage(isRtl ? 'en' : 'fa')}
          >
            {isRtl ? 'EN' : 'FA'}
          </Button>
          <Button
            type="text"
            icon={themeMode === 'dark' ? <SunOutlined /> : <MoonOutlined />}
            aria-label={t('nav.toggleTheme')}
            onClick={onToggleTheme}
          />
        </Space>
      </div>
      <div className={styles.centerBox}>
        <Card className={styles.card ?? ''}>{children}</Card>
      </div>
    </div>
  );
}
