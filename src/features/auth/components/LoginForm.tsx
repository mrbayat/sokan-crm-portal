import { ArrowLeftOutlined, LockOutlined, UserOutlined } from '@ant-design/icons';
import { Alert, App, Button, Form, Input, Select, Tag, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isHttpError } from '@/shared/api/problemDetails';
import { applyProblemDetailsToAntdForm, zodFieldRule } from '@/shared/forms/antdZod';
import { useLoginMutation } from '../api/authApi';
import { MOCK_SOKAN_USERS } from '../data/mockUsers';
import { loginSchema, type LoginInput } from '../schemas/authSchemas';

interface LoginFormProps {
  onSuccess?: () => void;
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const { t } = useTranslation('common');
  const { message } = App.useApp();
  const [form] = Form.useForm<LoginInput>();
  const [rootError, setRootError] = useState<string | null>(null);
  const [selectedDemoUserId, setSelectedDemoUserId] = useState<string | undefined>(undefined);
  const loginMutation = useLoginMutation();

  const showDevSelector = import.meta.env.DEV && import.meta.env.MODE !== 'test';
  const selectedDemoUser = MOCK_SOKAN_USERS.find((u) => u.userId === selectedDemoUserId);

  const handleDemoUserChange = (userId: string | undefined) => {
    setSelectedDemoUserId(userId);
    setRootError(null);
    const matched = MOCK_SOKAN_USERS.find((u) => u.userId === userId);
    if (matched) {
      form.setFieldsValue({
        username: matched.username,
        password: matched.password,
      });
    } else {
      form.setFieldsValue({ username: '', password: '' });
    }
  };

  const handleFinish = async (values: LoginInput) => {
    setRootError(null);
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      return;
    }

    try {
      const user = await loginMutation.mutateAsync(parsed.data);
      message.success(t('auth.loginSuccess', { name: user.fullName }));
      onSuccess?.();
    } catch (error) {
      if (isHttpError(error)) {
        const formAlert = applyProblemDetailsToAntdForm(form, error.problem);
        setRootError(formAlert);
        return;
      }
      setRootError(t('errors.network'));
    }
  };

  return (
    <div>
      <header className="mb-3.5 flex flex-col items-center gap-0.5 text-center">
        <Typography.Title level={3} className="auth-login-title">
          {t('auth.title')}
        </Typography.Title>
        <Typography.Paragraph type="secondary" className="auth-login-subtitle text-pretty">
          {t('auth.subtitle')}
        </Typography.Paragraph>
      </header>

      {showDevSelector ? (
        <div className="mb-3 rounded-[10px] border border-dashed border-blue-300 bg-slate-50 p-2.5 text-slate-900">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="demo-user-select" className="text-xs font-bold text-blue-900">
              {t('auth.demoSelectLabel')}
            </label>
            <Tag color="gold" className="m-0 text-[10.5px] font-bold">
              {t('auth.demoBadge')}
            </Tag>
          </div>
          <Select
            id="demo-user-select"
            allowClear
            className="w-full"
            placeholder={t('auth.demoSelectPlaceholder')}
            value={selectedDemoUserId}
            onChange={handleDemoUserChange}
            options={MOCK_SOKAN_USERS.map((u) => ({
              value: u.userId,
              label: `${u.roleLabel} — ${u.fullName}`,
            }))}
          />
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-600">
            {selectedDemoUser ? (
              <>
                <span>
                  {t('auth.personnelCodeLabel')}:{' '}
                  <code className="rounded bg-slate-200 px-1 text-slate-900">
                    {selectedDemoUser.personnelCode}
                  </code>{' '}
                  ·{' '}
                  <code className="rounded bg-slate-200 px-1 text-slate-900">
                    {selectedDemoUser.username}
                  </code>
                </span>
                <span>
                  <code className="rounded bg-slate-200 px-1 text-slate-900">
                    {selectedDemoUser.password}
                  </code>
                </span>
              </>
            ) : (
              <span>{t('auth.demoSelectHint')}</span>
            )}
          </div>
        </div>
      ) : null}

      {rootError ? (
        <div className="auth-login-alert">
          <Alert type="error" showIcon title={rootError} role="alert" />
        </div>
      ) : null}

      <Form<LoginInput>
        form={form}
        layout="vertical"
        className="auth-login-form"
        initialValues={{
          username: '',
          password: '',
        }}
        onFinish={(values) => void handleFinish(values)}
        requiredMark={false}
      >
        <Form.Item
          name="username"
          label={t('auth.usernameLabel')}
          rules={[zodFieldRule(loginSchema, 'username', t)]}
        >
          <Input
            dir="ltr"
            size="large"
            autoComplete="username"
            prefix={<UserOutlined />}
            placeholder={t('auth.usernamePlaceholder')}
          />
        </Form.Item>

        <Form.Item
          name="password"
          label={t('auth.passwordLabel')}
          rules={[zodFieldRule(loginSchema, 'password', t)]}
        >
          <Input.Password
            dir="ltr"
            size="large"
            autoComplete="current-password"
            prefix={<LockOutlined />}
            placeholder={t('auth.passwordPlaceholder')}
          />
        </Form.Item>

        <div className="mb-2.5 flex justify-end">
          <a
            href="#fava-recovery"
            className="text-xs font-medium text-brand"
            onClick={(e) => {
              e.preventDefault();
              message.info(t('auth.recoveryHint'));
            }}
          >
            {t('auth.recoveryLink')}
          </a>
        </div>

        <Form.Item className="mb-0">
          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            loading={loginMutation.isPending}
            icon={<ArrowLeftOutlined className="rtl-mirror" />}
            iconPlacement="end"
          >
            {t('auth.submit')}
          </Button>
        </Form.Item>
      </Form>
    </div>
  );
}
