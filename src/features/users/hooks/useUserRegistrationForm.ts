import { useQueryClient } from '@tanstack/react-query';
import { App, Form } from 'antd';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isHttpError } from '@/shared/api/problemDetails';
import { applyProblemDetailsToAntdForm } from '@/shared/forms/antdZod';
import { useActiveFocusAreasQuery, useActiveUnitsQuery } from '../api/userRegistrationApi';
import { usersKeys } from '../api/usersManagementApi';
import {
  getDomainsForPositions,
  getPositionsForUnit,
  REQUEST_REGISTRATION_POSITION_ID,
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
  username?: string;
  password?: string;
  firstName?: string;
  lastName?: string;
  organizationUnit?: string;
  positions?: string[];
  requestDomainIds?: string[];
  signatureFile?: File | undefined;
};

const MAX_EMPLOYEE_SUB_UNITS = 3;

const SELECTION_ERROR_FIELD: Record<RegistrationSelectionError, 'positions' | 'requestDomainIds'> =
  {
    positionNone: 'positions',
    positionNotInUnit: 'positions',
    positionExclusive: 'positions',
    domainNotForPosition: 'requestDomainIds',
    domainRequired: 'requestDomainIds',
    domainInvalid: 'requestDomainIds',
  };

export function useUserRegistrationForm(onSuccess?: (() => void) | undefined) {
  const { t } = useTranslation('common');
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [form] = Form.useForm<RegistrationFormValues>();
  const [submitting, setSubmitting] = useState(false);
  const requestRegistrationLabel = t('users.registration.requestRegistrationPosition');

  const unitsQuery = useActiveUnitsQuery();
  const focusAreasQuery = useActiveFocusAreasQuery();
  const apiUnits = unitsQuery.data;
  const apiFocusAreas = focusAreasQuery.data;
  const isLiveMode = apiUnits !== undefined;

  const selectedUnitId = Form.useWatch('organizationUnit', form);
  const selectedPositions = Form.useWatch('positions', form);

  const selectedApiUnit = useMemo(
    () => apiUnits?.find((unit) => unit.id === selectedUnitId),
    [apiUnits, selectedUnitId],
  );

  const unitOptions = useMemo(() => {
    if (apiUnits) {
      return apiUnits.map((unit) => ({ value: unit.id, label: unit.name }));
    }
    return USER_REGISTRATION_UNITS.map((unit) => ({ value: unit.id, label: unit.label }));
  }, [apiUnits]);

  const positionOptions = useMemo(() => {
    if (isLiveMode) {
      if (!selectedApiUnit) {
        return [];
      }
      const options: { value: string; label: string }[] = [];
      if (selectedApiUnit.registrationAllowed) {
        options.push({
          value: REQUEST_REGISTRATION_POSITION_ID,
          label: requestRegistrationLabel,
        });
      }
      for (const subUnit of selectedApiUnit.subUnits) {
        if (subUnit.status === 'active') {
          options.push({ value: subUnit.id, label: subUnit.name });
        }
      }
      return options;
    }

    return getPositionsForUnit(selectedUnitId, requestRegistrationLabel).map((position) => ({
      value: position.id,
      label: position.label,
    }));
  }, [isLiveMode, requestRegistrationLabel, selectedApiUnit, selectedUnitId]);

  const domainOptions = useMemo(() => {
    if (isLiveMode) {
      const positions = selectedPositions ?? [];
      if (
        !selectedApiUnit ||
        positions.length === 0 ||
        positions.includes(REQUEST_REGISTRATION_POSITION_ID)
      ) {
        return [];
      }
      const selectedSet = new Set(positions);
      const needsFocusArea = selectedApiUnit.subUnits.some(
        (subUnit) => selectedSet.has(subUnit.id) && subUnit.hasFocusArea,
      );
      if (!needsFocusArea) {
        return [];
      }
      return (apiFocusAreas ?? []).map((area) => ({
        value: area.id,
        label: `${area.name} (${area.abbreviation})`,
      }));
    }

    return getDomainsForPositions(selectedPositions ?? []).map((domain) => ({
      value: domain.id,
      label: domain.label,
    }));
  }, [apiFocusAreas, isLiveMode, selectedApiUnit, selectedPositions]);

  const handleUnitChange = () => {
    form.setFieldValue('positions', []);
    form.setFieldValue('requestDomainIds', []);
  };

  const pruneDomains = (positionIds: string[]) => {
    if (isLiveMode) {
      if (
        !selectedApiUnit ||
        positionIds.includes(REQUEST_REGISTRATION_POSITION_ID) ||
        !selectedApiUnit.subUnits.some((su) => positionIds.includes(su.id) && su.hasFocusArea)
      ) {
        form.setFieldValue('requestDomainIds', []);
      }
      return;
    }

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

    if (isLiveMode) {
      const hasRegistrationAccess = parsed.data.positions.includes(
        REQUEST_REGISTRATION_POSITION_ID,
      );
      if (hasRegistrationAccess && parsed.data.positions.length > 1) {
        form.setFields([
          { name: 'positions', errors: [t('users.registration.positionExclusive')] },
        ]);
        return;
      }
      if (!hasRegistrationAccess && parsed.data.positions.length > MAX_EMPLOYEE_SUB_UNITS) {
        form.setFields([{ name: 'positions', errors: [t('users.registration.positionMaxThree')] }]);
        return;
      }
      if (domainOptions.length > 0 && parsed.data.requestDomainIds.length === 0) {
        form.setFields([
          { name: 'requestDomainIds', errors: [t('users.registration.domainRequired')] },
        ]);
        return;
      }
    } else {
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
    }

    setSubmitting(true);
    try {
      const record = await registerUser(parsed.data, { unit: selectedApiUnit });
      await queryClient.invalidateQueries({ queryKey: usersKeys.all });
      message.success(
        t('users.registration.success', {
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

  return {
    form,
    submitting,
    unitsLoading: unitsQuery.isLoading,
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
