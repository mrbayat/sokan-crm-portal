import { ArrowLeftOutlined, LockOutlined, UserOutlined } from '@ant-design/icons';
import { Alert, App, Button, Form, Input, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isHttpError } from '@/shared/api/problemDetails';
import { applyProblemDetailsToAntdForm, zodFieldRule } from '@/shared/forms/antdZod';
import { useLoginMutation } from '../api/authApi';
import { loginSchema, type LoginInput } from '../schemas/authSchemas';

interface LoginFormProps {
  onSuccess?: () => void;
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const { t } = useTranslation('common');
  const { message } = App.useApp();
  const [form] = Form.useForm<LoginInput>();
  const [rootError, setRootError] = useState<string | null>(null);
  const loginMutation = useLoginMutation();

  const handleFinish = async (values: LoginInput) => {
    setRootError(null);
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      return;
    }

    try {
      await loginMutation.mutateAsync(parsed.data);
      message.success(t('auth.loginSuccess'));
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
      <header className="mb-6 flex flex-col items-center gap-1 text-center">
        <Typography.Title level={3} className="auth-login-title">
          {t('auth.title')}
        </Typography.Title>
        <Typography.Paragraph type="secondary" className="auth-login-subtitle text-pretty">
          {t('auth.subtitle')}
        </Typography.Paragraph>
      </header>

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

        <div className="mb-4 flex justify-end">
          <a
            href="#fava-recovery"
            className="text-[12px] leading-[18px] font-medium text-[color:var(--auth-primary,#1d4ed8)] hover:text-[color:var(--auth-primary-hover,#1e40af)]"
          >
            {t('auth.recoveryLink')}
          </a>
        </div>

        <Form.Item className="auth-form-item-flush">
          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            loading={loginMutation.isPending}
            icon={<ArrowLeftOutlined />}
            iconPlacement="end"
          >
            {t('auth.submit')}
          </Button>
        </Form.Item>
      </Form>
    </div>
  );
}
