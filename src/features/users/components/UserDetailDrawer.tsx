import {
  CheckCircleOutlined,
  CrownOutlined,
  EditOutlined,
  KeyOutlined,
  StopOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Avatar, Button, Descriptions, Drawer, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import type { ApiFocusArea, ApiUnit } from '../api/userRegistrationApi';
import type { ApiUserDetails } from '../api/usersManagementApi';
import { EmployeeSignaturePreview } from './EmployeeSignaturePreview';

export interface UserDetailDrawerProps {
  user: ApiUserDetails | null;
  open: boolean;
  isSelf: boolean;
  units: readonly ApiUnit[];
  focusAreas: readonly ApiFocusArea[];
  onClose: () => void;
  onEdit: (user: ApiUserDetails) => void;
  onResetPassword: (user: ApiUserDetails) => void;
  onToggleStatus: (user: ApiUserDetails) => void;
}

function formatDateTime(value: string | null, locale: string): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR' : 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function UserDetailDrawer({
  user,
  open,
  isSelf,
  units,
  focusAreas,
  onClose,
  onEdit,
  onResetPassword,
  onToggleStatus,
}: UserDetailDrawerProps) {
  const { t, i18n } = useTranslation('common');

  const unit = user?.employee ? units.find((u) => u.id === user.employee?.unitId) : undefined;
  const subUnitById = new Map((unit?.subUnits ?? []).map((su) => [su.id, su]));
  const focusAreaById = new Map(focusAreas.map((fa) => [fa.id, fa]));

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width={480}
      title={t('users.management.detailTitle')}
      footer={
        user && !isSelf ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              icon={user.status === 'active' ? <StopOutlined /> : <CheckCircleOutlined />}
              danger={user.status === 'active'}
              onClick={() => onToggleStatus(user)}
            >
              {user.status === 'active'
                ? t('users.management.actions.deactivate')
                : t('users.management.actions.activate')}
            </Button>
            <Button icon={<KeyOutlined />} onClick={() => onResetPassword(user)}>
              {t('users.management.actions.resetPassword')}
            </Button>
            <Button type="primary" icon={<EditOutlined />} onClick={() => onEdit(user)}>
              {t('users.management.actions.edit')}
            </Button>
          </div>
        ) : null
      }
    >
      {user ? (
        <div className="space-y-5">
          <div className="flex items-center gap-3.5 rounded-[12px] border border-border-base bg-bg-surface p-4">
            <Avatar
              size={48}
              icon={user.role === 'admin' ? <CrownOutlined /> : <UserOutlined />}
              style={{
                backgroundColor: user.role === 'admin' ? '#fef6e8' : '#e6f1f8',
                color: user.role === 'admin' ? '#b45309' : '#0369a1',
              }}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[15px] font-semibold text-text-primary">
                  {user.firstName} {user.lastName}
                </span>
                {isSelf ? <Tag color="blue">{t('users.management.youBadge')}</Tag> : null}
              </div>
              <div className="mt-0.5 font-mono text-[12.5px] text-text-secondary" dir="ltr">
                @{user.username}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Tag
                  color={user.role === 'admin' ? 'gold' : 'geekblue'}
                  icon={user.role === 'admin' ? <CrownOutlined /> : <UserOutlined />}
                >
                  {user.role === 'admin'
                    ? t('users.management.roles.admin')
                    : t('users.management.roles.employee')}
                </Tag>
                <Tag color={user.status === 'active' ? 'success' : 'default'}>
                  {user.status === 'active'
                    ? t('users.management.status.active')
                    : t('users.management.status.inactive')}
                </Tag>
              </div>
            </div>
          </div>

          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label={t('users.management.fields.createdAt')}>
              {formatDateTime(user.createdAt, i18n.language)}
            </Descriptions.Item>
            <Descriptions.Item label={t('users.management.fields.lastLoginAt')}>
              {formatDateTime(user.lastLoginAt, i18n.language)}
            </Descriptions.Item>
            <Descriptions.Item label={t('users.management.fields.editedAt')}>
              {formatDateTime(user.editedAt, i18n.language)}
            </Descriptions.Item>
            <Descriptions.Item label={t('users.management.fields.mustChangePassword')}>
              {user.mustChangePassword ? t('users.management.yes') : t('users.management.no')}
            </Descriptions.Item>
          </Descriptions>

          {user.employee ? (
            <div className="space-y-3">
              <h3 className="m-0 text-[13.5px] font-semibold text-text-primary">
                {t('users.management.employeeSection')}
              </h3>
              <Descriptions column={1} bordered size="small">
                <Descriptions.Item label={t('users.registration.organizationUnit')}>
                  {unit?.name ?? user.employee.unitId}
                </Descriptions.Item>
                <Descriptions.Item label={t('users.management.fields.registrationAccess')}>
                  {user.employee.registrationAccess
                    ? t('users.management.yes')
                    : t('users.management.no')}
                </Descriptions.Item>
                {!user.employee.registrationAccess ? (
                  <Descriptions.Item label={t('users.registration.position')}>
                    <div className="space-y-2">
                      {user.employee.subUnits.map((su) => {
                        const subUnit = subUnitById.get(su.subUnitId);
                        return (
                          <div key={su.subUnitId} className="space-y-1">
                            <div className="font-medium text-text-primary">
                              {subUnit?.name ?? su.subUnitId}
                            </div>
                            {su.focusAreaIds.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {su.focusAreaIds.map((faId) => {
                                  const fa = focusAreaById.get(faId);
                                  return (
                                    <Tag key={faId} className="m-0">
                                      {fa ? `${fa.name} (${fa.abbreviation})` : faId}
                                    </Tag>
                                  );
                                })}
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </Descriptions.Item>
                ) : null}
              </Descriptions>

              {user.employee.signatureFileId ? (
                <div className="space-y-1.5">
                  <div className="text-[12.5px] font-medium text-text-secondary">
                    {t('users.management.signatureSection')}
                  </div>
                  <EmployeeSignaturePreview fileId={user.employee.signatureFileId} />
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </Drawer>
  );
}
