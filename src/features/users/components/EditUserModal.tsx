import { App, Form, Input, Modal } from 'antd';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { isHttpError } from '@/shared/api/problemDetails';
import { applyProblemDetailsToAntdForm, zodFieldRule } from '@/shared/forms/antdZod';
import { useEditUserMutation, type ApiUserDetails } from '../api/usersManagementApi';
import { SignatureUploadField } from './SignatureUploadField';

const editUserSchema = z.object({
  firstName: z.string().trim().min(1, 'validation.required').max(100),
  lastName: z.string().trim().min(1, 'validation.required').max(100),
  signatureFile: z.custom<File>((val) => val instanceof File).optional(),
});

type EditUserFormValues = {
  firstName: string;
  lastName: string;
  signatureFile?: File | undefined;
};

export interface EditUserModalProps {
  user: ApiUserDetails | null;
  open: boolean;
  onClose: () => void;
}

export function EditUserModal({ user, open, onClose }: EditUserModalProps) {
  const { t } = useTranslation('common');
  const { message } = App.useApp();
  const [form] = Form.useForm<EditUserFormValues>();
  const editMutation = useEditUserMutation();
  const translate = (key: string) => t(key);

  useEffect(() => {
    if (open && user) {
      form.setFieldsValue({
        firstName: user.firstName,
        lastName: user.lastName,
        signatureFile: undefined,
      });
    }
  }, [form, open, user]);

  const handleSubmit = async (values: EditUserFormValues) => {
    if (!user) return;
    const parsed = editUserSchema.safeParse(values);
    if (!parsed.success) {
      form.setFields(
        parsed.error.issues.map((issue) => ({
          name: issue.path[0] as keyof EditUserFormValues,
          errors: [t(issue.message)],
        })),
      );
      return;
    }

    try {
      const updated = await editMutation.mutateAsync({
        id: user.id,
        firstName: parsed.data.firstName,
        lastName: parsed.data.lastName,
        signatureFile: user.role === 'employee' ? parsed.data.signatureFile : undefined,
      });
      message.success(
        t('users.management.messages.updated', {
          name: `${updated.firstName} ${updated.lastName}`,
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
      confirmLoading={editMutation.isPending}
      destroyOnHidden
      title={
        user
          ? t('users.management.editTitle', { name: `${user.firstName} ${user.lastName}` })
          : t('users.management.actions.edit')
      }
      okText={t('masterData.actions.saveEdit')}
      cancelText={t('masterData.actions.deleteConfirmCancel')}
    >
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={(values) => void handleSubmit(values)}
        className="pt-2"
      >
        <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          <Form.Item
            name="firstName"
            label={t('users.registration.firstName')}
            rules={[zodFieldRule(editUserSchema, 'firstName', translate)]}
          >
            <Input placeholder={t('users.registration.firstNamePlaceholder')} />
          </Form.Item>

          <Form.Item
            name="lastName"
            label={t('users.registration.lastName')}
            rules={[zodFieldRule(editUserSchema, 'lastName', translate)]}
          >
            <Input placeholder={t('users.registration.lastNamePlaceholder')} />
          </Form.Item>
        </div>

        {user?.role === 'employee' ? (
          <Form.Item name="signatureFile" label={t('users.management.fields.optionalSignature')}>
            <SignatureUploadField disabled={editMutation.isPending} />
          </Form.Item>
        ) : null}
      </Form>
    </Modal>
  );
}
