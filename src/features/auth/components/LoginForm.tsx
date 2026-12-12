import {
  ArrowRightOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Alert, App, Button, Form, Input, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { env } from '@/app/config/env';
import { isHttpError } from '@/shared/api/problemDetails';
import { applyProblemDetailsToAntdForm, zodFieldRule } from '@/shared/forms/antdZod';
import { useLoginMutation } from '../api/authApi';
import { MOCK_SOKAN_USERS, type MockSokanUser } from '../data/mockUsers';
import { loginSchema, type LoginInput } from '../schemas/authSchemas';

export interface LoginFormProps {
  onSuccess?: (() => void) | undefined;
  pendingCountsByUserId?: Readonly<Record<string, number>> | undefined;
}

const DEFAULT_DEMO_USER_ID = 'usr-ops-01';

const SHORT_ROLE_LABELS: Record<string, string> = {
  ROLE_APPLICANT_UNIT: 'یگان متقاضی',
  ROLE_OPERATIONS_DEP: 'معاونت عملیات',
  ROLE_PLAN_BUDGET_DEP: 'طرح و برنامه',
  ROLE_LOGISTICS_CMD: 'فرماندهی آماد',
  ROLE_RND_ORG: 'جهاد خودکفایی',
  ROLE_LOGISTICS_DEP: 'معاونت آماد',
};

const AVATAR_META: Record<string, { char: string; bg: string; fg: string }> = {
  ROLE_APPLICANT_UNIT: { char: 'ک', bg: '#e6f1f8', fg: '#0369a1' },
  ROLE_OPERATIONS_DEP: { char: 'ر', bg: '#faf3e2', fg: '#9a6b12' },
  ROLE_PLAN_BUDGET_DEP: { char: 'ن', bg: '#e5f4ee', fg: '#047857' },
  ROLE_LOGISTICS_CMD: { char: 'م', bg: '#eef0f3', fg: '#0f172a' },
  ROLE_RND_ORG: { char: 'ش', bg: '#fdf1e1', fg: '#b45309' },
  ROLE_LOGISTICS_DEP: { char: 'ف', bg: '#f1ebfd', fg: '#6d28d9' },
};

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'] as const;

function formatPendingCount(value: number, isFa: boolean): string {
  return isFa
    ? new Intl.NumberFormat('fa-IR', { useGrouping: false }).format(value)
    : String(value);
}

function formatVersion(version: string, isFa: boolean): string {
  return isFa ? version.replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)] ?? digit) : version;
}

export function LoginForm({ onSuccess, pendingCountsByUserId }: LoginFormProps) {
  const { t, i18n } = useTranslation('common');
  const { message } = App.useApp();
  const [form] = Form.useForm<LoginInput>();
  const [rootError, setRootError] = useState<string | null>(null);

  const showDevSelector = import.meta.env.DEV && import.meta.env.MODE !== 'test';
  const defaultDemoUser = showDevSelector
    ? MOCK_SOKAN_USERS.find((u) => u.userId === DEFAULT_DEMO_USER_ID)
    : undefined;

  const [selectedDemoUserId, setSelectedDemoUserId] = useState<string | undefined>(
    defaultDemoUser?.userId,
  );
  const loginMutation = useLoginMutation();
  const isFa = i18n.language === 'fa';

  const selectedDemoUser = showDevSelector
    ? MOCK_SOKAN_USERS.find((u) => u.userId === selectedDemoUserId)
    : undefined;

  const handleSelectDemoUser = (user: MockSokanUser) => {
    setSelectedDemoUserId(user.userId);
    setRootError(null);
    form.setFieldsValue({
      username: user.username,
      password: user.password,
    });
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
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="auth-secure-badge">
          <span className="auth-secure-dot" aria-hidden />
          <LockOutlined className="text-[11px]" aria-hidden />
          <span>{t('auth.secureBadge')}</span>
        </span>
        <span className="auth-version-label">
          {t('auth.versionLabel', { version: formatVersion(env.VITE_APP_VERSION, isFa) })}
        </span>
      </div>

      <header className="mb-2.5 flex flex-col items-start gap-0.5 text-start">
        <Typography.Title level={3} className="auth-login-title">
          {t('auth.title')}
        </Typography.Title>
        <Typography.Paragraph type="secondary" className="auth-login-subtitle text-pretty">
          {t('auth.subtitle')}
        </Typography.Paragraph>
      </header>

      {showDevSelector ? (
        <div className="auth-dev-mock-box mb-2.5">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="auth-dev-mock-title">{t('auth.demoSelectLabel')}</span>
            <span className="auth-dev-mock-badge">{t('auth.demoBadge')}</span>
          </div>

          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {MOCK_SOKAN_USERS.map((user) => {
              const isSelected = user.userId === selectedDemoUserId;
              const pendingCount = pendingCountsByUserId?.[user.userId] ?? 0;
              const avatar = AVATAR_META[user.roleCode] ?? {
                char: user.fullName.charAt(0),
                bg: '#eef0f3',
                fg: '#0b1220',
              };
              const displayCount = formatPendingCount(pendingCount, isFa);
              const shortRole = isFa
                ? (SHORT_ROLE_LABELS[user.roleCode] ?? user.roleLabel)
                : user.roleLabel;

              return (
                <button
                  key={user.userId}
                  type="button"
                  onClick={() => handleSelectDemoUser(user)}
                  aria-pressed={isSelected}
                  className={`auth-mock-user-card ${isSelected ? 'auth-mock-user-card--active' : ''}`}
                >
                  <span
                    className="auth-mock-avatar"
                    style={{ backgroundColor: avatar.bg, color: avatar.fg }}
                    aria-hidden
                  >
                    {avatar.char}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="auth-mock-role">{shortRole}</span>
                    <span className="auth-mock-name">{user.fullName}</span>
                  </span>
                  <span
                    className={`auth-mock-count ${pendingCount === 0 ? 'auth-mock-count--zero' : ''}`}
                    title={t('nav.cartable')}
                  >
                    {displayCount}
                  </span>
                </button>
              );
            })}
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
          username: defaultDemoUser?.username ?? '',
          password: defaultDemoUser?.password ?? '',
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
            prefix={<UserOutlined className="text-slate-400" />}
            suffix={
              selectedDemoUser ? (
                <span className="auth-personnel-chip" dir={isFa ? 'rtl' : 'ltr'}>
                  <span>{t('auth.personnelCodeLabel')}</span>
                  <span className="font-mono tabular-nums" dir="ltr">
                    {selectedDemoUser.personnelCode}
                  </span>
                </span>
              ) : undefined
            }
            placeholder={t('auth.usernamePlaceholder')}
            onChange={() => {
              if (selectedDemoUserId) {
                setSelectedDemoUserId(undefined);
              }
            }}
          />
        </Form.Item>

        <div className="relative">
          <a
            href="#fava-recovery"
            className="auth-recovery-link absolute top-0 end-0 z-10 text-xs font-medium"
            onClick={(e) => {
              e.preventDefault();
              message.info(t('auth.recoveryHint'));
            }}
          >
            {t('auth.recoveryLink')}
          </a>
          <Form.Item
            name="password"
            label={t('auth.passwordLabel')}
            rules={[zodFieldRule(loginSchema, 'password', t)]}
          >
            <Input.Password
              dir="ltr"
              size="large"
              autoComplete="current-password"
              prefix={<LockOutlined className="text-slate-400" />}
              placeholder={t('auth.passwordPlaceholder')}
            />
          </Form.Item>
        </div>

        <Form.Item className="auth-form-item-flush mt-1">
          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            className="auth-submit-btn"
            loading={loginMutation.isPending}
            icon={<ArrowRightOutlined className="rtl-mirror" />}
            iconPlacement="end"
          >
            {t('auth.submit')}
          </Button>
        </Form.Item>
      </Form>

      <div className="auth-identity-note mt-2.5 flex items-center justify-center gap-1.5 text-center text-[11px]">
        <SafetyCertificateOutlined aria-hidden />
        <span>{t('auth.identityNote')}</span>
      </div>
    </div>
  );
}
