import { App, Form } from 'antd';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  getDomainsForPositions,
  getPositionsForUnit,
  USER_REGISTRATION_UNITS,
  validateRegistrationSelection,
  type RegistrationSelectionError,
} from '../data/userRegistrationLookups';
import {
  userRegistrationSchema,
  type UserRegistrationInput,
} from '../schemas/userRegistrationSchemas';
import { registerUser } from '../services/userRegistrationService';

type RegistrationFormValues = {
  firstName?: string;
  lastName?: string;
  organizationUnit?: string;
  positions?: string[];
  requestDomainIds?: string[];
  signatureFile?: File | undefined;
};

const SELECTION_ERROR_FIELD: Record<RegistrationSelectionError, 'positions' | 'requestDomainIds'> =
  {
    positionNone: 'positions',
    positionNotInUnit: 'positions',
    positionExclusive: 'positions',
    domainNotForPosition: 'requestDomainIds',
    domainRequired: 'requestDomainIds',
    domainInvalid: 'requestDomainIds',
  };

export function useUserRegistrationForm() {
  const { t } = useTranslation('common');
  const { message } = App.useApp();
  const [form] = Form.useForm<RegistrationFormValues>();
  const [submitting, setSubmitting] = useState(false);
  const requestRegistrationLabel = t('users.registration.requestRegistrationPosition');

  const selectedUnitId = Form.useWatch('organizationUnit', form);
  const selectedPositions = Form.useWatch('positions', form);

  const unitOptions = useMemo(
    () => USER_REGISTRATION_UNITS.map((unit) => ({ value: unit.id, label: unit.label })),
    [],
  );

  const positionOptions = useMemo(
    () =>
      getPositionsForUnit(selectedUnitId, requestRegistrationLabel).map((position) => ({
        value: position.id,
        label: position.label,
      })),
    [requestRegistrationLabel, selectedUnitId],
  );

  const domainOptions = useMemo(
    () =>
      getDomainsForPositions(selectedPositions ?? []).map((domain) => ({
        value: domain.id,
        label: domain.label,
      })),
    [selectedPositions],
  );

  const handleUnitChange = () => {
    form.setFieldValue('positions', []);
    form.setFieldValue('requestDomainIds', []);
  };

  const pruneDomains = (positionIds: string[]) => {
    const allowed = new Set(getDomainsForPositions(positionIds).map((domain) => domain.id));
    const current = form.getFieldValue('requestDomainIds') ?? [];
    form.setFieldValue(
      'requestDomainIds',
      current.filter((id: string) => allowed.has(id)),
    );
  };

  const handleSubmit = async (values: RegistrationFormValues) => {
    const parsed = userRegistrationSchema.safeParse({
      ...values,
      positions: values.positions ?? [],
      requestDomainIds: values.requestDomainIds ?? [],
    });
    if (!parsed.success) {
      form.setFields(
        parsed.error.issues.map((issue) => ({
          name: issue.path[0] as keyof RegistrationFormValues,
          errors: [t(issue.message)],
        })),
      );
      return;
    }

    const selectionError = validateRegistrationSelection({
      ...parsed.data,
      requestRegistrationLabel,
    });
    if (selectionError) {
      form.setFields([
        {
          name: SELECTION_ERROR_FIELD[selectionError],
          errors: [t(`users.registration.${selectionError}`)],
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
    domainOptions,
    selectedUnitId,
    handleUnitChange,
    pruneDomains,
    handleSubmit,
  };
}

export type { UserRegistrationInput };
