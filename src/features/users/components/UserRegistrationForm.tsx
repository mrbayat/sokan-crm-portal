import { Button, Form, Input, Select } from 'antd';
import { useTranslation } from 'react-i18next';
import { zodFieldRule } from '@/shared/forms/antdZod';
import { useUserRegistrationForm } from '../hooks/useUserRegistrationForm';
import { userRegistrationSchema } from '../schemas/userRegistrationSchemas';
import { SignatureUploadField } from './SignatureUploadField';

export function UserRegistrationForm() {
  const { t } = useTranslation('common');
  const {
    form,
    submitting,
    unitOptions,
    positionOptions,
    selectedUnitId,
    handleUnitChange,
    handleSubmit,
  } = useUserRegistrationForm();
  const translate = (key: string) => t(key);

  return (
    <Form
      form={form}
      layout="vertical"
      requiredMark={false}
      onFinish={(values) => void handleSubmit(values)}
      className="mx-auto max-w-2xl"
    >
      <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
        <Form.Item
          name="firstName"
          label={t('users.registration.firstName')}
          rules={[zodFieldRule(userRegistrationSchema, 'firstName', translate)]}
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
          rules={[zodFieldRule(userRegistrationSchema, 'lastName', translate)]}
        >
          <Input
            size="large"
            autoComplete="family-name"
            placeholder={t('users.registration.lastNamePlaceholder')}
          />
        </Form.Item>
      </div>

      <Form.Item
        name="organizationUnit"
        label={t('users.registration.organizationUnit')}
        rules={[zodFieldRule(userRegistrationSchema, 'organizationUnit', translate)]}
      >
        <Select
          size="large"
          showSearch
          optionFilterProp="label"
          allowClear
          placeholder={t('users.registration.organizationUnitPlaceholder')}
          options={unitOptions}
          onChange={handleUnitChange}
        />
      </Form.Item>

      <Form.Item
        name="position"
        label={t('users.registration.position')}
        rules={[zodFieldRule(userRegistrationSchema, 'position', translate)]}
      >
        <Select
          size="large"
          showSearch
          optionFilterProp="label"
          allowClear
          disabled={!selectedUnitId}
          placeholder={
            selectedUnitId
              ? t('users.registration.positionPlaceholder')
              : t('users.registration.positionSelectUnitFirst')
          }
          options={positionOptions}
        />
      </Form.Item>

      <Form.Item
        name="signatureFile"
        label={t('users.registration.signature')}
        rules={[
          {
            validator: async (_, value: unknown) => {
              const result = userRegistrationSchema.shape.signatureFile.safeParse(value);
              if (!result.success) {
                throw new Error(t(result.error.issues[0]?.message ?? 'validation.required'));
              }
            },
          },
        ]}
      >
        <SignatureUploadField disabled={submitting} />
      </Form.Item>

      <div className="flex justify-end pt-2">
        <Button type="primary" htmlType="submit" size="large" loading={submitting}>
          {t('users.registration.submit')}
        </Button>
      </div>
    </Form>
  );
}
