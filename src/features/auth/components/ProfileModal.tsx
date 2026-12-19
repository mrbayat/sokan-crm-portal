import { App, Descriptions, Form, Input, Modal } from 'antd';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { isHttpError } from '@/shared/api/problemDetails';
import { applyProblemDetailsToAntdForm, zodFieldRule } from '@/shared/forms/antdZod';
import { useUpdateProfileMutation } from '../api/authApi';
import {
  updateProfileSchema,
  type AuthUser,
  type UpdateProfileInput,
} from '../schemas/authSchemas';

export interface ProfileModalProps {
  user: AuthUser | null;
  open: boolean;
  onClose: () => void;
}

export function ProfileModal({ user, open, onClose }: ProfileModalProps) {
  const { t } = useTranslation('common');
  const { message } = App.useApp();
  const [form] = Form.useForm<UpdateProfileInput>();
  const updateProfileMutation = useUpdateProfileMutation();
  const translate = (key: string) => t(key);

  useEffect(() => {
    if (open && user) {
      form.setFieldsValue({
        firstName: user.firstName,
        lastName: user.lastName,
      });
    }
  }, [form, open, user]);

  const handleSubmit = async (values: UpdateProfileInput) => {
    const parsed = updateProfileSchema.safeParse(values);
    if (!parsed.success) {
      form.setFields(
        parsed.error.issues.map((issue) => ({
          name: issue.path[0] as keyof UpdateProfileInput,
          errors: [t(issue.message)],
        })),
      );
      return;
    }

    try {
      await updateProfileMutation.mutateAsync(parsed.data);
      message.success(t('auth.profileUpdated'));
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
      confirmLoading={updateProfileMutation.isPending}
      destroyOnHidden
      title={t('auth.profileTitle')}
      okText={t('masterData.actions.saveEdit')}
      cancelText={t('masterData.actions.deleteConfirmCancel')}
    >
      {user ? (
        <div className="space-y-4 pt-2">
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label={t('users.registration.username')}>
              <span className="font-mono" dir="ltr">
                @{user.username}
              </span>
            </Descriptions.Item>
            <Descriptions.Item label={t('users.management.columns.role')}>
              {user.roleLabel}
            </Descriptions.Item>
          </Descriptions>

          <Form
            form={form}
            layout="vertical"
            requiredMark={false}
            onFinish={(values) => void handleSubmit(values)}
          >
            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              <Form.Item
                name="firstName"
                label={t('users.registration.firstName')}
                rules={[zodFieldRule(updateProfileSchema, 'firstName', translate)]}
              >
                <Input placeholder={t('users.registration.firstNamePlaceholder')} />
              </Form.Item>

              <Form.Item
                name="lastName"
                label={t('users.registration.lastName')}
                rules={[zodFieldRule(updateProfileSchema, 'lastName', translate)]}
              >
                <Input placeholder={t('users.registration.lastNamePlaceholder')} />
              </Form.Item>
            </div>
          </Form>
        </div>
      ) : null}
    </Modal>
  );
}
