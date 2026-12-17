import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { Alert, App, Form, Input, Select } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { env, isMocksEnabled } from '@/app/config/env';
import { isHttpError } from '@/shared/api/problemDetails';
import { applyProblemDetailsToAntdForm, zodFieldRule } from '@/shared/forms/antdZod';
import { useLoginMutation } from '../api/authApi';
import { MOCK_SOKAN_USERS, type MockSokanUser } from '../data/mockUsers';
import { loginSchema, type LoginInput } from '../schemas/authSchemas';

export interface LoginFormProps {
  onSuccess?: (() => void) | undefined;
  pendingCountsByUserId?: Readonly<Record<string, number>> | undefined;
}

const DEFAULT_DEMO_USER_ID = 'usr-req-01';

const AVATAR_META: Record<string, { char: string; bg: string; fg: string }> = {
  ROLE_APPLICANT_UNIT: { char: 'ک', bg: '#e6f1f8', fg: '#0369a1' },
  ROLE_OPERATIONS_DEP: { char: 'ر', bg: '#faf3e2', fg: '#9a6b12' },
  ROLE_OPS_EVAL_MGR: { char: 'ا', bg: '#fef6e8', fg: '#b45309' },
  ROLE_OPS_COMPLIANCE_MGR: { char: 'ط', bg: '#f3f0e8', fg: '#92400e' },
  ROLE_PLAN_BUDGET_DEP: { char: 'ن', bg: '#e5f4ee', fg: '#047857' },
  ROLE_PLAN_MGR: { char: 'ب', bg: '#e8f5ef', fg: '#065f46' },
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

  const showDevSelector = isMocksEnabled && import.meta.env.MODE !== 'test';
  const defaultDemoUser = showDevSelector
    ? MOCK_SOKAN_USERS.find((u) => u.userId === DEFAULT_DEMO_USER_ID)
    : undefined;

  const [selectedDemoUserId, setSelectedDemoUserId] = useState<string | undefined>(
    defaultDemoUser?.userId,
  );
  const loginMutation = useLoginMutation();
  const isFa = i18n.language === 'fa';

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
      {showDevSelector ? (
        <div className="mb-2.5">
          <div className="mb-1 flex items-center justify-between gap-2 text-[11px] text-white/75">
            <span>{t('auth.demoSelectLabel')}</span>
            <span className="rounded-full bg-[#e2be62]/20 px-1.5 py-0.5 text-[9.5px] font-bold text-[#f1e6c6]">
              {t('auth.demoBadge')}
            </span>
          </div>

          <Select<string>
            className="w-full"
            value={selectedDemoUserId ?? null}
            placeholder={t('auth.demoSelectPlaceholder')}
            aria-label={t('auth.demoSelectLabel')}
            onChange={(userId) => {
              const found = MOCK_SOKAN_USERS.find((u) => u.userId === userId);
              if (found) {
                handleSelectDemoUser(found);
              }
            }}
            options={MOCK_SOKAN_USERS.map((user) => {
              const pendingCount = pendingCountsByUserId?.[user.userId] ?? 0;
              const avatar = AVATAR_META[user.roleCode] ?? {
                char: user.fullName.charAt(0),
                bg: '#eef0f3',
                fg: '#0b1220',
              };
              const displayCount = formatPendingCount(pendingCount, isFa);
              const position = user.rankAndTitle.trim();
              const caption = position
                ? `${user.roleLabel} · ${user.organizationUnit} · ${position}`
                : `${user.roleLabel} · ${user.organizationUnit}`;

              return {
                value: user.userId,
                label: (
                  <span className="flex items-center gap-2">
                    <span
                      className="grid size-5 shrink-0 place-items-center rounded-full text-[10.5px] font-bold"
                      style={{ backgroundColor: avatar.bg, color: avatar.fg }}
                      aria-hidden
                    >
                      {avatar.char}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium">
                      {caption} · {user.fullName}
                    </span>
                    <span className="rounded-full bg-[#e2be62]/25 px-1.5 text-[10.5px] font-semibold text-[#9a6b12]">
                      {displayCount}
                    </span>
                  </span>
                ),
              };
            })}
          />
        </div>
      ) : null}

      {rootError ? (
        <div className="mb-3">
          <Alert type="error" showIcon title={rootError} role="alert" />
        </div>
      ) : null}

      <Form<LoginInput>
        form={form}
        layout="vertical"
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
            autoComplete="username"
            prefix={<UserOutlined aria-hidden />}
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
            autoComplete="current-password"
            prefix={<LockOutlined aria-hidden />}
            placeholder={t('auth.passwordPlaceholder')}
          />
        </Form.Item>

        <Form.Item className="mb-0 pt-1">
          <button type="submit" disabled={loginMutation.isPending} className="sokan-glass-submit">
            {t('auth.submit')}
          </button>
        </Form.Item>
      </Form>

      <div className="mt-2 text-center text-[10.5px] text-white/55">
        {t('auth.versionLabel', { version: formatVersion(env.VITE_APP_VERSION, isFa) })}
      </div>
    </div>
  );
}
