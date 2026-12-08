import { LockOutlined, MailOutlined } from '@ant-design/icons';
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
      <Typography.Title level={4} style={{ marginBlockStart: 0 }}>
        {t('auth.title')}
      </Typography.Title>
      <Typography.Paragraph type="secondary">{t('auth.subtitle')}</Typography.Paragraph>

      {rootError ? (
        <Alert
          type="error"
          showIcon
          title={rootError}
          style={{ marginBlockEnd: 16 }}
          role="alert"
        />
      ) : null}

      <Form<LoginInput>
        form={form}
        layout="vertical"
        initialValues={{ email: '', password: '' }}
        onFinish={(values) => void handleFinish(values)}
        requiredMark={false}
      >
        <Form.Item
          name="email"
          label={t('auth.emailLabel')}
          rules={[zodFieldRule(loginSchema, 'email', t)]}
        >
          <Input
            dir="ltr"
            type="email"
            autoComplete="email"
            prefix={<MailOutlined />}
            placeholder={t('auth.emailPlaceholder')}
          />
        </Form.Item>

        <Form.Item
          name="password"
          label={t('auth.passwordLabel')}
          rules={[zodFieldRule(loginSchema, 'password', t)]}
        >
          <Input.Password
            dir="ltr"
            autoComplete="current-password"
            prefix={<LockOutlined />}
            placeholder={t('auth.passwordPlaceholder')}
          />
        </Form.Item>

        <Form.Item style={{ marginBlockEnd: 0 }}>
          <Button type="primary" htmlType="submit" block loading={loginMutation.isPending}>
            {t('auth.submit')}
          </Button>
        </Form.Item>
      </Form>
    </div>
  );
}
