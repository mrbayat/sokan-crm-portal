import { ArrowRightOutlined, UserAddOutlined } from '@ant-design/icons';
import { Button, Tabs } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { AdminRegistrationForm } from '../components/AdminRegistrationForm';
import { UserRegistrationForm } from '../components/UserRegistrationForm';

export function UserRegistrationPage() {
  const { t } = useTranslation('common');
  const navigate = useNavigate();

  const handleCreated = () => {
    void navigate('/users');
  };

  return (
    <div className="sokan-card">
      <div className="sokan-card-header">
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex text-[18px] text-accent" aria-hidden>
              <UserAddOutlined />
            </span>
            <div>
              <h1 className="m-0 text-[17px] font-semibold text-text-primary">
                {t('users.registration.title')}
              </h1>
              <p className="m-0 mt-0.5 text-[12.5px] text-text-secondary">
                {t('users.registration.subtitle')}
              </p>
            </div>
          </div>

          <Button
            icon={<ArrowRightOutlined className="rtl-mirror" />}
            onClick={() => void navigate('/users')}
          >
            {t('users.management.backToList')}
          </Button>
        </div>
      </div>
      <div className="sokan-card-body">
        <Tabs
          defaultActiveKey="employee"
          items={[
            {
              key: 'employee',
              label: t('users.registration.employeeTab'),
              children: <UserRegistrationForm onSuccess={handleCreated} />,
            },
            {
              key: 'admin',
              label: t('users.registration.adminTab'),
              children: <AdminRegistrationForm onSuccess={handleCreated} />,
            },
          ]}
        />
      </div>
    </div>
  );
}
