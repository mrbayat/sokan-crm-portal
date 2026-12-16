import { App, Form } from 'antd';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getPositionsForUnit, USER_REGISTRATION_UNITS } from '../data/userRegistrationLookups';
import {
  userRegistrationSchema,
  type UserRegistrationInput,
} from '../schemas/userRegistrationSchemas';
import { registerUser } from '../services/userRegistrationService';

type RegistrationFormValues = {
  firstName?: string;
  lastName?: string;
  organizationUnit?: string;
  position?: string;
  signatureFile?: File | undefined;
};

export function useUserRegistrationForm() {
  const { t } = useTranslation('common');
  const { message } = App.useApp();
  const [form] = Form.useForm<RegistrationFormValues>();
  const [submitting, setSubmitting] = useState(false);

  const selectedUnitId = Form.useWatch('organizationUnit', form);

  const unitOptions = useMemo(
    () => USER_REGISTRATION_UNITS.map((unit) => ({ value: unit.id, label: unit.label })),
    [],
  );

  const positionOptions = useMemo(
    () =>
      getPositionsForUnit(selectedUnitId).map((position) => ({
        value: position.id,
        label: position.label,
      })),
    [selectedUnitId],
  );

  const handleUnitChange = () => {
    form.setFieldValue('position', undefined);
  };

  const handleSubmit = async (values: RegistrationFormValues) => {
    const parsed = userRegistrationSchema.safeParse(values);
    if (!parsed.success) {
      const fieldErrors = parsed.error.issues.map((issue) => ({
        name: issue.path[0] as keyof RegistrationFormValues,
        errors: [t(issue.message)],
      }));
      form.setFields(fieldErrors);
      return;
    }

    const allowedPositions = getPositionsForUnit(parsed.data.organizationUnit);
    const positionAllowed = allowedPositions.some((item) => item.id === parsed.data.position);
    if (!positionAllowed) {
      form.setFields([
        {
          name: 'position',
          errors: [t('users.registration.positionNotInUnit')],
        },
      ]);
      return;
    }

    setSubmitting(true);
    try {
      const record = await registerUser(parsed.data);
      message.success(
        t('users.registration.success', {
          name: `${record.firstName} ${record.lastName}`,
        }),
      );
      form.resetFields();
    } catch {
      message.error(t('errors.network'));
    } finally {
      setSubmitting(false);
    }
  };

  return {
    form,
    submitting,
    unitOptions,
    positionOptions,
    selectedUnitId,
    handleUnitChange,
    handleSubmit,
  };
}

export type { UserRegistrationInput };
