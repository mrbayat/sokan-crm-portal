import { Alert, App, Form, Input, Modal } from 'antd';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { isHttpError } from '@/shared/api/problemDetails';
import { applyProblemDetailsToAntdForm, zodFieldRule } from '@/shared/forms/antdZod';
import { useChangePasswordMutation } from '../api/authApi';
import {
  changePasswordBaseSchema,
  changePasswordSchema,
  type ChangePasswordInput,
} from '../schemas/authSchemas';

export interface ChangePasswordModalProps {
  open: boolean;
  forced?: boolean;
  onClose: () => void;
}

export function ChangePasswordModal({ open, forced = false, onClose }: ChangePasswordModalProps) {
  const { t } = useTranslation('common');
  const { message } = App.useApp();
  const [form] = Form.useForm<ChangePasswordInput>();
  const changePasswordMutation = useChangePasswordMutation();
  const translate = (key: string) => t(key);

  useEffect(() => {
    if (open) {
      form.resetFields();
    }
  }, [form, open]);

  const handleSubmit = async (values: ChangePasswordInput) => {
    const parsed = changePasswordSchema.safeParse(values);
    if (!parsed.success) {
      form.setFields(
        parsed.error.issues.map((issue) => ({
          name: issue.path[0] as keyof ChangePasswordInput,
          errors: [t(issue.message)],
        })),
      );
      return;
    }

    try {
      await changePasswordMutation.mutateAsync(parsed.data);
      message.success(t('auth.changePasswordSuccess'));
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
      onCancel={() => {
        if (!forced) onClose();
      }}
      closable={!forced}
      maskClosable={!forced}
      keyboard={!forced}
      cancelButtonProps={forced ? { style: { display: 'none' } } : {}}
      onOk={() => form.submit()}
      confirmLoading={changePasswordMutation.isPending}
      destroyOnHidden
      title={t('auth.changePasswordTitle')}
      okText={t('auth.changePasswordSubmit')}
      cancelText={t('masterData.actions.deleteConfirmCancel')}
    >
      {forced ? (
        <Alert
          type="warning"
          showIcon
          title={t('auth.mustChangePasswordNotice')}
          className="mb-4 mt-2"
        />
      ) : null}

      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={(values) => void handleSubmit(values)}
        className="pt-1"
      >
        <Form.Item
          name="currentPassword"
          label={t('auth.currentPasswordLabel')}
          rules={[zodFieldRule(changePasswordBaseSchema, 'currentPassword', translate)]}
        >
          <Input.Password
            size="large"
            dir="ltr"
            autoComplete="current-password"
            placeholder="••••••••"
          />
        </Form.Item>

        <Form.Item
          name="newPassword"
          label={t('auth.newPasswordLabel')}
          rules={[zodFieldRule(changePasswordBaseSchema, 'newPassword', translate)]}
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
