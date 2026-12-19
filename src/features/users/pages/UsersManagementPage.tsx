import {
  CheckCircleOutlined,
  CrownOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  KeyOutlined,
  SearchOutlined,
  StopOutlined,
  TeamOutlined,
  UserAddOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import {
  App,
  Alert,
  Avatar,
  Button,
  Input,
  Popconfirm,
  Segmented,
  Select,
  Table,
  Tag,
  Tooltip,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { sessionQueryOptions } from '@/features/auth';
import { isHttpError } from '@/shared/api/problemDetails';
import { useActiveFocusAreasQuery, useActiveUnitsQuery } from '../api/userRegistrationApi';
import {
  useActivateUserMutation,
  useDeactivateUserMutation,
  useDeleteUserMutation,
  useUsersListQuery,
  type ApiUserDetails,
  type UserRole,
  type UserStatus,
} from '../api/usersManagementApi';
import { EditUserModal } from '../components/EditUserModal';
import { ResetPasswordModal } from '../components/ResetPasswordModal';
import { UserDetailDrawer } from '../components/UserDetailDrawer';

type RoleFilter = 'all' | UserRole;
type SearchField = 'firstName' | 'lastName' | 'username';

export function UsersManagementPage() {
  const { t, i18n } = useTranslation('common');
  const { message } = App.useApp();
  const navigate = useNavigate();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [statusFilter, setStatusFilter] = useState<UserStatus | 'all'>('all');
  const [searchField, setSearchField] = useState<SearchField>('firstName');
  const [searchText, setSearchText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchText.trim());
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchText]);

  const [editingUser, setEditingUser] = useState<ApiUserDetails | null>(null);
  const [resettingUser, setResettingUser] = useState<ApiUserDetails | null>(null);
  const [viewingUser, setViewingUser] = useState<ApiUserDetails | null>(null);

  const sessionQuery = useQuery(sessionQueryOptions);
  const currentUserId = sessionQuery.data?.id;

  const usersQuery = useUsersListQuery({
    page,
    pageSize,
    status: statusFilter === 'all' ? undefined : statusFilter,
    firstName: searchField === 'firstName' && debouncedSearch ? debouncedSearch : undefined,
    lastName: searchField === 'lastName' && debouncedSearch ? debouncedSearch : undefined,
    username: searchField === 'username' && debouncedSearch ? debouncedSearch : undefined,
  });
  const unitsQuery = useActiveUnitsQuery();
  const focusAreasQuery = useActiveFocusAreasQuery();

  const activateMutation = useActivateUserMutation();
  const deactivateMutation = useDeactivateUserMutation();
  const deleteMutation = useDeleteUserMutation();

  const units = useMemo(() => unitsQuery.data ?? [], [unitsQuery.data]);
  const focusAreas = useMemo(() => focusAreasQuery.data ?? [], [focusAreasQuery.data]);
  const unitNameById = useMemo(() => new Map(units.map((unit) => [unit.id, unit.name])), [units]);

  const allItems = useMemo(() => usersQuery.data?.items ?? [], [usersQuery.data?.items]);

  const roleCounts = useMemo(() => {
    let admin = 0;
    let employee = 0;
    for (const item of allItems) {
      if (item.role === 'admin') admin += 1;
      else employee += 1;
    }
    return { all: allItems.length, admin, employee };
  }, [allItems]);

  const filteredUsers = useMemo(() => {
    if (roleFilter === 'all') {
      return allItems;
    }
    return allItems.filter((item) => item.role === roleFilter);
  }, [allItems, roleFilter]);

  const handleToggleStatus = async (user: ApiUserDetails) => {
    try {
      if (user.status === 'active') {
        const updated = await deactivateMutation.mutateAsync(user.id);
        if (viewingUser?.id === user.id) setViewingUser(updated);
        message.success(
          t('users.management.messages.deactivated', {
            name: `${user.firstName} ${user.lastName}`,
          }),
        );
      } else {
        const updated = await activateMutation.mutateAsync(user.id);
        if (viewingUser?.id === user.id) setViewingUser(updated);
        message.success(
          t('users.management.messages.activated', {
            name: `${user.firstName} ${user.lastName}`,
          }),
        );
      }
    } catch (error) {
      if (isHttpError(error)) {
        message.error(error.problem.detail ?? t('errors.network'));
      } else {
        message.error(t('errors.network'));
      }
    }
  };

  const handleDeleteUser = async (user: ApiUserDetails) => {
    try {
      await deleteMutation.mutateAsync(user.id);
      if (viewingUser?.id === user.id) setViewingUser(null);
      message.success(
        t('users.management.messages.deleted', {
          name: `${user.firstName} ${user.lastName}`,
        }),
      );
    } catch (error) {
      if (isHttpError(error)) {
        message.error(error.problem.detail ?? t('errors.network'));
      } else {
        message.error(t('errors.network'));
      }
    }
  };

  const formatShortDate = (value: string | null) => {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '—';
    return new Intl.DateTimeFormat(i18n.language === 'fa' ? 'fa-IR' : 'en-US', {
      dateStyle: 'medium',
    }).format(d);
  };

  const columns: ColumnsType<ApiUserDetails> = [
    {
      title: t('users.management.columns.user'),
      key: 'user',
      render: (_, record) => {
        const isSelf = record.id === currentUserId;
        return (
          <div className="flex items-center gap-3">
            <Avatar
              size={36}
              icon={record.role === 'admin' ? <CrownOutlined /> : <UserOutlined />}
              style={{
                backgroundColor: record.role === 'admin' ? '#fef6e8' : '#e6f1f8',
                color: record.role === 'admin' ? '#b45309' : '#0369a1',
              }}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-medium text-text-primary">
                <span className="truncate">
                  {record.firstName} {record.lastName}
                </span>
                {isSelf ? (
                  <Tag color="blue" className="m-0 text-[10.5px]">
                    {t('users.management.youBadge')}
                  </Tag>
                ) : null}
              </div>
              <div className="font-mono text-[12px] text-text-secondary" dir="ltr">
                @{record.username}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      title: t('users.management.columns.role'),
      dataIndex: 'role',
      key: 'role',
      width: 150,
      render: (role: UserRole) => (
        <Tag
          color={role === 'admin' ? 'gold' : 'geekblue'}
          icon={role === 'admin' ? <CrownOutlined /> : <UserOutlined />}
        >
          {role === 'admin'
            ? t('users.management.roles.admin')
            : t('users.management.roles.employee')}
        </Tag>
      ),
    },
    {
      title: t('users.management.columns.unit'),
      key: 'unit',
      render: (_, record) => {
        if (record.role === 'admin' || !record.employee) {
          return (
            <span className="text-[12.5px] text-text-secondary">
              {t('users.management.adminScope')}
            </span>
          );
        }
        const unitName = unitNameById.get(record.employee.unitId) ?? '—';
        return (
          <div className="space-y-0.5">
            <div className="text-[13px] font-medium text-text-primary">{unitName}</div>
            <div className="text-[11.5px] text-text-secondary">
              {record.employee.registrationAccess
                ? t('users.registration.requestRegistrationPosition')
                : t('users.management.subUnitsCount', {
                    count: record.employee.subUnits.length,
                  })}
            </div>
          </div>
        );
      },
    },
    {
      title: t('users.management.columns.status'),
      dataIndex: 'status',
      key: 'status',
      width: 110,
      render: (status: UserStatus) => (
        <Tag color={status === 'active' ? 'success' : 'default'}>
          {status === 'active'
            ? t('users.management.status.active')
            : t('users.management.status.inactive')}
        </Tag>
      ),
    },
    {
      title: t('users.management.columns.lastLogin'),
      dataIndex: 'lastLoginAt',
      key: 'lastLoginAt',
      width: 135,
      render: (value: string | null) => (
        <span className="text-[12.5px] text-text-secondary">{formatShortDate(value)}</span>
      ),
    },
    {
      title: t('users.management.columns.actions'),
      key: 'actions',
      width: 170,
      render: (_, record) => {
        const isSelf = record.id === currentUserId;
        const isActive = record.status === 'active';
        return (
          <div className="flex items-center gap-1">
            <Tooltip title={t('users.management.actions.view')}>
              <Button
                type="text"
                size="small"
                icon={<EyeOutlined />}
                aria-label={t('users.management.actions.view')}
                onClick={() => setViewingUser(record)}
              />
            </Tooltip>

            <Tooltip
              title={
                isSelf
                  ? t('users.management.selfActionDisabled')
                  : t('users.management.actions.edit')
              }
            >
              <Button
                type="text"
                size="small"
                icon={<EditOutlined />}
                aria-label={t('users.management.actions.edit')}
                disabled={isSelf}
                onClick={() => setEditingUser(record)}
              />
            </Tooltip>

            <Tooltip
              title={
                isSelf
                  ? t('users.management.selfActionDisabled')
                  : t('users.management.actions.resetPassword')
              }
            >
              <Button
                type="text"
                size="small"
                icon={<KeyOutlined />}
                aria-label={t('users.management.actions.resetPassword')}
                disabled={isSelf}
                onClick={() => setResettingUser(record)}
              />
            </Tooltip>

            {isActive ? (
              <Popconfirm
                title={t('users.management.confirmDeactivate')}
                okText={t('users.management.actions.deactivate')}
                cancelText={t('masterData.actions.deleteConfirmCancel')}
                disabled={isSelf}
                onConfirm={() => void handleToggleStatus(record)}
              >
                <Tooltip
                  title={
                    isSelf
                      ? t('users.management.selfActionDisabled')
                      : t('users.management.actions.deactivate')
                  }
                >
                  <Button
                    type="text"
                    size="small"
                    danger
                    icon={<StopOutlined />}
                    aria-label={t('users.management.actions.deactivate')}
                    disabled={isSelf}
                    loading={deactivateMutation.isPending}
                  />
                </Tooltip>
              </Popconfirm>
            ) : (
              <Tooltip title={t('users.management.actions.activate')}>
                <Button
                  type="text"
                  size="small"
                  icon={<CheckCircleOutlined className="text-success" />}
                  aria-label={t('users.management.actions.activate')}
                  loading={activateMutation.isPending}
                  onClick={() => void handleToggleStatus(record)}
                />
              </Tooltip>
            )}

            <Popconfirm
              title={t('users.management.confirmDelete')}
              okText={t('masterData.actions.deleteConfirmOk')}
              cancelText={t('masterData.actions.deleteConfirmCancel')}
              disabled={isSelf}
              onConfirm={() => void handleDeleteUser(record)}
            >
              <Tooltip
                title={
                  isSelf
                    ? t('users.management.selfActionDisabled')
                    : t('users.management.actions.delete')
                }
              >
                <Button
                  type="text"
                  size="small"
                  danger
                  icon={<DeleteOutlined />}
                  aria-label={t('users.management.actions.delete')}
                  disabled={isSelf}
                  loading={deleteMutation.isPending}
                />
              </Tooltip>
            </Popconfirm>
          </div>
        );
      },
    },
  ];

  return (
    <div className="sokan-card">
      <div className="sokan-card-header">
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex text-[18px] text-accent" aria-hidden>
              <TeamOutlined />
            </span>
            <div>
              <h1 className="m-0 text-[17px] font-semibold text-text-primary">
                {t('users.management.title')}
              </h1>
              <p className="m-0 mt-0.5 text-[12.5px] text-text-secondary">
                {t('users.management.subtitle')}
              </p>
            </div>
          </div>

          <Button
            type="primary"
            icon={<UserAddOutlined />}
            size="large"
            onClick={() => void navigate('/users/register')}
          >
            {t('users.management.addUser')}
          </Button>
        </div>
      </div>

      <div className="sokan-card-body space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-border-base bg-bg-surface p-3">
          <Segmented<RoleFilter>
            value={roleFilter}
            onChange={(value) => setRoleFilter(value)}
            options={[
              {
                value: 'all',
                label: `${t('users.management.roles.all')} (${roleCounts.all})`,
              },
              {
                value: 'admin',
                label: `${t('users.management.roles.admin')} (${roleCounts.admin})`,
                icon: <CrownOutlined />,
              },
              {
                value: 'employee',
                label: `${t('users.management.roles.employee')} (${roleCounts.employee})`,
                icon: <UserOutlined />,
              },
            ]}
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <Select<UserStatus | 'all'>
              value={statusFilter}
              onChange={(value) => {
                setStatusFilter(value);
                setPage(1);
              }}
              className="w-36"
              options={[
                { value: 'all', label: t('users.management.status.all') },
                { value: 'active', label: t('users.management.status.active') },
                { value: 'inactive', label: t('users.management.status.inactive') },
              ]}
            />

            <Select<SearchField>
              value={searchField}
              onChange={(value) => {
                setSearchField(value);
                setPage(1);
              }}
              className="w-36"
              aria-label={t('users.management.searchFieldLabel')}
              options={[
                { value: 'firstName', label: t('users.registration.firstName') },
                { value: 'lastName', label: t('users.registration.lastName') },
                { value: 'username', label: t('users.registration.username') },
              ]}
            />

            <Input
              allowClear
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setPage(1);
              }}
              onPressEnter={() => {
                setDebouncedSearch(searchText.trim());
                setPage(1);
              }}
              prefix={<SearchOutlined className="text-text-muted" />}
              placeholder={t(`users.management.searchPlaceholders.${searchField}`)}
              className="w-60"
            />
          </div>
        </div>

        {usersQuery.isError && isHttpError(usersQuery.error) ? (
          <Alert
            type="warning"
            showIcon
            title={usersQuery.error.problem.detail ?? t('errors.network')}
          />
        ) : null}

        <Table<ApiUserDetails>
          rowKey="id"
          columns={columns}
          dataSource={filteredUsers}
          loading={usersQuery.isLoading || usersQuery.isFetching}
          locale={{ emptyText: t('users.management.empty') }}
          pagination={{
            current: usersQuery.data?.page ?? page,
            pageSize: usersQuery.data?.pageSize ?? pageSize,
            total: usersQuery.data?.total ?? 0,
            showSizeChanger: true,
            showTotal: (total) => t('users.management.totalCount', { total }),
            onChange: (nextPage, nextSize) => {
              setPage(nextPage);
              setPageSize(nextSize);
            },
          }}
        />
      </div>

      <EditUserModal
        user={editingUser}
        open={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
      />

      <ResetPasswordModal
        user={resettingUser}
        open={Boolean(resettingUser)}
        onClose={() => setResettingUser(null)}
      />

      <UserDetailDrawer
        user={viewingUser}
        open={Boolean(viewingUser)}
        isSelf={viewingUser?.id === currentUserId}
        units={units}
        focusAreas={focusAreas}
        onClose={() => setViewingUser(null)}
        onEdit={(u) => {
          setViewingUser(null);
          setEditingUser(u);
        }}
        onResetPassword={(u) => {
          setViewingUser(null);
          setResettingUser(u);
        }}
        onToggleStatus={(u) => void handleToggleStatus(u)}
      />
    </div>
  );
}
