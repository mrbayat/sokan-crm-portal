import { App, Form, Input, Modal } from 'antd';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { isHttpError } from '@/shared/api/problemDetails';
import { applyProblemDetailsToAntdForm, zodFieldRule } from '@/shared/forms/antdZod';
import { useResetUserPasswordMutation, type ApiUserDetails } from '../api/usersManagementApi';

const resetPasswordSchema = z.object({
  newPassword: z
    .string()
    .min(8, 'validation.passwordMin')
    .max(128)
    .refine((value) => /[a-zA-Z]/.test(value) && /\d/.test(value), {
      message: 'users.registration.passwordPolicy',
    }),
});

type ResetPasswordFormValues = {
  newPassword: string;
};

export interface ResetPasswordModalProps {
  user: ApiUserDetails | null;
  open: boolean;
  onClose: () => void;
}

export function ResetPasswordModal({ user, open, onClose }: ResetPasswordModalProps) {
  const { t } = useTranslation('common');
  const { message } = App.useApp();
  const [form] = Form.useForm<ResetPasswordFormValues>();
  const resetMutation = useResetUserPasswordMutation();
  const translate = (key: string) => t(key);

  useEffect(() => {
    if (open) {
      form.resetFields();
    }
  }, [form, open]);

  const handleSubmit = async (values: ResetPasswordFormValues) => {
    if (!user) return;
    const parsed = resetPasswordSchema.safeParse(values);
    if (!parsed.success) {
      form.setFields(
        parsed.error.issues.map((issue) => ({
          name: issue.path[0] as keyof ResetPasswordFormValues,
          errors: [t(issue.message)],
        })),
      );
      return;
    }

    try {
      await resetMutation.mutateAsync({
        id: user.id,
        newPassword: parsed.data.newPassword,
      });
      message.success(
        t('users.management.messages.passwordReset', {
          name: `${user.firstName} ${user.lastName}`,
        }),
      );
      onClose();
    } catch (error) {
      if (isHttpError(error)) {
        const formAlert = applyProblemDetailsToAntdForm(form, error.problem);
        message.error(formAlert ?? error.problem.detail ?? t('errors.network'));
      } else {
        message.error(t('errors.network'));
      }
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      onOk={() => form.submit()}
      confirmLoading={resetMutation.isPending}
      destroyOnHidden
      title={
        user
          ? t('users.management.resetPasswordTitle', {
              name: `${user.firstName} ${user.lastName}`,
            })
          : t('users.management.actions.resetPassword')
      }
      okText={t('users.management.actions.resetPassword')}
      cancelText={t('masterData.actions.deleteConfirmCancel')}
    >
      <p className="mb-3 mt-1 text-[12.5px] text-text-secondary">
        {t('users.management.resetPasswordHint')}
      </p>

      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={(values) => void handleSubmit(values)}
      >
        <Form.Item
          name="newPassword"
          label={t('users.management.fields.newPassword')}
          rules={[zodFieldRule(resetPasswordSchema, 'newPassword', translate)]}
        >
          <Input.Password
            size="large"
            dir="ltr"
            autoComplete="new-password"
            placeholder={t('users.registration.passwordPlaceholder')}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
