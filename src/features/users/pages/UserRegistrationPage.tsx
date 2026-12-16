import { UserAddOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { UserRegistrationForm } from '../components/UserRegistrationForm';

export function UserRegistrationPage() {
  const { t } = useTranslation('common');

  return (
    <div className="sokan-card">
      <div className="sokan-card-header">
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
      </div>
      <div className="sokan-card-body">
        <UserRegistrationForm />
      </div>
    </div>
  );
}
