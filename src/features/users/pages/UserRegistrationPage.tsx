import { ArrowRightOutlined, EditOutlined, UserAddOutlined } from '@ant-design/icons';
import { Alert, Button, Flex, Spin, Tabs } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { isHttpError } from '@/shared/api/problemDetails';
import { useUserDetailQuery } from '../api/usersManagementApi';
import { AdminRegistrationForm } from '../components/AdminRegistrationForm';
import { UserRegistrationForm } from '../components/UserRegistrationForm';

export function UserRegistrationPage() {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);
  const userQuery = useUserDetailQuery(id);

  const handleDone = () => {
    void navigate('/users');
  };

  return (
    <div className="sokan-card">
      <div className="sokan-card-header">
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex text-[18px] text-accent" aria-hidden>
              {isEditMode ? <EditOutlined /> : <UserAddOutlined />}
            </span>
            <div>
              <h1 className="m-0 text-[17px] font-semibold text-text-primary">
                {isEditMode ? t('users.management.editPageTitle') : t('users.registration.title')}
              </h1>
              <p className="m-0 mt-0.5 text-[12.5px] text-text-secondary">
                {isEditMode
                  ? t('users.management.editPageSubtitle')
                  : t('users.registration.subtitle')}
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
        {isEditMode ? (
          userQuery.isLoading ? (
            <Flex justify="center" align="center" className="py-12">
              <Spin size="large" />
            </Flex>
          ) : userQuery.isError || !userQuery.data ? (
            <Alert
              type="error"
              showIcon
              title={
                isHttpError(userQuery.error)
                  ? (userQuery.error.problem.detail ?? t('errors.network'))
                  : t('errors.network')
              }
            />
          ) : userQuery.data.role === 'admin' ? (
            <AdminRegistrationForm editUser={userQuery.data} onSuccess={handleDone} />
          ) : (
            <UserRegistrationForm editUser={userQuery.data} onSuccess={handleDone} />
          )
        ) : (
          <Tabs
            defaultActiveKey="employee"
            items={[
              {
                key: 'employee',
                label: t('users.registration.employeeTab'),
                children: <UserRegistrationForm onSuccess={handleDone} />,
              },
              {
                key: 'admin',
                label: t('users.registration.adminTab'),
                children: <AdminRegistrationForm onSuccess={handleDone} />,
              },
            ]}
          />
        )}
      </div>
    </div>
  );
}
