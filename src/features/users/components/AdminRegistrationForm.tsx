import { useQueryClient } from '@tanstack/react-query';
import { App, Button, Form, Input } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isHttpError } from '@/shared/api/problemDetails';
import { applyProblemDetailsToAntdForm, zodFieldRule } from '@/shared/forms/antdZod';
import { usersKeys } from '../api/usersManagementApi';
import {
  adminRegistrationSchema,
  type AdminRegistrationInput,
} from '../schemas/userRegistrationSchemas';
import { registerAdminUser } from '../services/userRegistrationService';

export interface AdminRegistrationFormProps {
  onSuccess?: (() => void) | undefined;
}

export function AdminRegistrationForm({ onSuccess }: AdminRegistrationFormProps) {
  const { t } = useTranslation('common');
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [form] = Form.useForm<AdminRegistrationInput>();
  const [submitting, setSubmitting] = useState(false);
  const translate = (key: string) => t(key);

  const handleSubmit = async (values: AdminRegistrationInput) => {
    const parsed = adminRegistrationSchema.safeParse(values);
    if (!parsed.success) {
      form.setFields(
        parsed.error.issues.map((issue) => ({
          name: issue.path[0] as keyof AdminRegistrationInput,
          errors: [t(issue.message)],
        })),
      );
      return;
    }

    setSubmitting(true);
    try {
      const record = await registerAdminUser(parsed.data);
      await queryClient.invalidateQueries({ queryKey: usersKeys.all });
      message.success(
        t('users.registration.adminSuccess', {
          name: `${record.firstName} ${record.lastName}`,
        }),
      );
      form.resetFields();
      onSuccess?.();
    } catch (error) {
      if (isHttpError(error)) {
        const formAlert = applyProblemDetailsToAntdForm(form, error.problem);
        message.error(formAlert ?? error.problem.detail ?? t('errors.network'));
      } else {
        message.error(t('errors.network'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Form
      form={form}
      layout="vertical"
      requiredMark={false}
      onFinish={(values) => void handleSubmit(values)}
      className="mx-auto max-w-2xl"
    >
      <p className="mb-4 mt-0 text-[12.5px] text-text-secondary">
        {t('users.registration.adminSubtitle')}
      </p>

      <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
        <Form.Item
          name="username"
          label={t('users.registration.username')}
          rules={[zodFieldRule(adminRegistrationSchema, 'username', translate)]}
        >
          <Input
            size="large"
            dir="ltr"
            autoComplete="username"
            placeholder={t('users.registration.usernamePlaceholder')}
          />
        </Form.Item>

        <Form.Item
          name="password"
          label={t('users.registration.password')}
          rules={[zodFieldRule(adminRegistrationSchema, 'password', translate)]}
        >
          <Input.Password
            size="large"
            dir="ltr"
            autoComplete="new-password"
            placeholder={t('users.registration.passwordPlaceholder')}
          />
        </Form.Item>
      </div>

      <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
        <Form.Item
          name="firstName"
          label={t('users.registration.firstName')}
          rules={[zodFieldRule(adminRegistrationSchema, 'firstName', translate)]}
        >
          <Input
            size="large"
            autoComplete="given-name"
            placeholder={t('users.registration.firstNamePlaceholder')}
          />
        </Form.Item>

        <Form.Item
          name="lastName"
          label={t('users.registration.lastName')}
          rules={[zodFieldRule(adminRegistrationSchema, 'lastName', translate)]}
        >
          <Input
            size="large"
            autoComplete="family-name"
            placeholder={t('users.registration.lastNamePlaceholder')}
          />
        </Form.Item>
      </div>

      <div className="flex justify-end pt-2">
        <Button type="primary" htmlType="submit" size="large" loading={submitting}>
          {t('users.registration.adminSubmit')}
        </Button>
      </div>
    </Form>
  );
}
