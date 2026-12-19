import { Button, Form, Input, Select } from 'antd';
import { useTranslation } from 'react-i18next';
import { zodFieldRule } from '@/shared/forms/antdZod';
import type { ApiUserDetails } from '../api/usersManagementApi';
import { REQUEST_REGISTRATION_POSITION_ID } from '../data/userRegistrationLookups';
import { useUserRegistrationForm } from '../hooks/useUserRegistrationForm';
import { userRegistrationSchema } from '../schemas/userRegistrationSchemas';
import { EmployeeSignaturePreview } from './EmployeeSignaturePreview';
import { PositionMultiSelect } from './PositionMultiSelect';
import { SignatureUploadField } from './SignatureUploadField';

export interface UserRegistrationFormProps {
  onSuccess?: (() => void) | undefined;
  editUser?: ApiUserDetails | undefined;
}

export function UserRegistrationForm({ onSuccess, editUser }: UserRegistrationFormProps) {
  const { t } = useTranslation('common');
  const {
    form,
    isEditMode,
    existingSignatureRemoved,
    handleRemoveExistingSignature,
    submitting,
    unitsLoading,
    unitOptions,
    positionOptions,
    domainOptions,
    selectedUnitId,
    handleUnitChange,
    pruneDomains,
    handleSubmit,
  } = useUserRegistrationForm(onSuccess, editUser);
  const translate = (key: string) => t(key);
  const showPositionRule = positionOptions.some(
    (option) => option.value === REQUEST_REGISTRATION_POSITION_ID,
  );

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
          name="username"
          label={t('users.registration.username')}
          rules={isEditMode ? [] : [zodFieldRule(userRegistrationSchema, 'username', translate)]}
        >
          <Input
            size="large"
            dir="ltr"
            autoComplete="username"
            disabled={isEditMode}
            placeholder={t('users.registration.usernamePlaceholder')}
          />
        </Form.Item>

        {!isEditMode ? (
          <Form.Item
            name="password"
            label={t('users.registration.password')}
            rules={[zodFieldRule(userRegistrationSchema, 'password', translate)]}
          >
            <Input.Password
              size="large"
              dir="ltr"
              autoComplete="new-password"
              placeholder={t('users.registration.passwordPlaceholder')}
            />
          </Form.Item>
        ) : null}
      </div>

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
          loading={unitsLoading}
          disabled={isEditMode || submitting || unitsLoading}
        />
      </Form.Item>

      <Form.Item
        name="positions"
        label={t('users.registration.position')}
        rules={isEditMode ? [] : [zodFieldRule(userRegistrationSchema, 'positions', translate)]}
        extra={showPositionRule ? t('users.registration.positionSelectionNote') : null}
      >
        <PositionMultiSelect
          options={selectedUnitId ? positionOptions : []}
          disabled={isEditMode || submitting || !selectedUnitId}
          placeholder={
            !selectedUnitId
              ? t('users.registration.positionSelectUnitFirst')
              : positionOptions.length === 0
                ? t('users.registration.positionNone')
                : t('users.registration.positionPlaceholder')
          }
          onResolved={pruneDomains}
        />
      </Form.Item>

      {domainOptions.length > 0 ? (
        <Form.Item
          name="requestDomainIds"
          label={t('users.registration.domain')}
          required
          rules={[
            {
              validator: async (_, value: unknown) => {
                if (!Array.isArray(value) || value.length === 0) {
                  throw new Error(t('users.registration.domainRequired'));
                }
              },
            },
            zodFieldRule(userRegistrationSchema, 'requestDomainIds', translate),
          ]}
        >
          <Select
            mode="multiple"
            size="large"
            showSearch
            allowClear
            className="w-full"
            optionFilterProp="label"
            placeholder={t('users.registration.domainPlaceholder')}
            options={domainOptions}
            loading={unitsLoading}
            disabled={isEditMode || submitting || unitsLoading}
          />
        </Form.Item>
      ) : null}

      <Form.Item
        name="signatureFile"
        label={t('users.registration.signature')}
        rules={[
          {
            validator: async (_, value: unknown) => {
              if (isEditMode && !existingSignatureRemoved && value === undefined) {
                return;
              }
              const result = userRegistrationSchema.shape.signatureFile.safeParse(value);
              if (!result.success) {
                throw new Error(t(result.error.issues[0]?.message ?? 'validation.required'));
              }
            },
          },
        ]}
      >
        {isEditMode && editUser?.employee?.signatureFileId && !existingSignatureRemoved ? (
          <EmployeeSignaturePreview
            fileId={editUser.employee.signatureFileId}
            onRemove={handleRemoveExistingSignature}
            disabled={submitting}
          />
        ) : (
          <SignatureUploadField disabled={submitting} />
        )}
      </Form.Item>

      <div className="flex justify-end pt-2">
        <Button type="primary" htmlType="submit" size="large" loading={submitting}>
          {isEditMode ? t('masterData.actions.saveEdit') : t('users.registration.submit')}
        </Button>
      </div>
    </Form>
  );
}
