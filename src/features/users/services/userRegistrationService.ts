import { isMocksEnabled } from '@/app/config/env';
import {
  registerAdmin,
  registerEmployee,
  uploadSignatureFile,
  type ApiUnit,
  type RegisterEmployeePayload,
} from '../api/userRegistrationApi';
import {
  REQUEST_DOMAINS,
  REQUEST_REGISTRATION_POSITION_ID,
  USER_REGISTRATION_POSITIONS,
  USER_REGISTRATION_UNITS,
} from '../data/userRegistrationLookups';
import type {
  AdminRegistrationInput,
  UserRegistrationInput,
} from '../schemas/userRegistrationSchemas';

export interface RegisteredUserRecord {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
}

export interface RegisterUserOptions {
  unit?: ApiUnit | undefined;
}

function positionLabel(id: string): string {
  if (id === REQUEST_REGISTRATION_POSITION_ID) {
    return 'ثبت درخواست';
  }
  return USER_REGISTRATION_POSITIONS.find((item) => item.id === id)?.label ?? id;
}

function labelsFor(ids: string[], source: readonly { id: string; label: string }[]): string[] {
  return ids.map((id) => source.find((item) => item.id === id)?.label ?? id);
}

export async function registerUser(
  input: UserRegistrationInput,
  options: RegisterUserOptions = {},
): Promise<RegisteredUserRecord> {
  if (isMocksEnabled || !options.unit) {
    void positionLabel;
    void labelsFor;
    void USER_REGISTRATION_UNITS;
    void REQUEST_DOMAINS;
    return {
      id: `usr-reg-${Date.now()}`,
      username: input.username,
      firstName: input.firstName,
      lastName: input.lastName,
    };
  }

  const uploadedSignature = await uploadSignatureFile(input.signatureFile);
  const hasRegistrationAccess = input.positions.includes(REQUEST_REGISTRATION_POSITION_ID);

  const payload: RegisterEmployeePayload = {
    username: input.username.trim(),
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    password: input.password,
    signatureFileId: uploadedSignature.id,
    unitId: options.unit.id,
    registrationAccess: hasRegistrationAccess,
  };

  if (!hasRegistrationAccess) {
    const subUnitById = new Map(options.unit.subUnits.map((su) => [su.id, su]));
    payload.subUnits = input.positions.map((subUnitId) => {
      const subUnit = subUnitById.get(subUnitId);
      if (subUnit?.hasFocusArea) {
        return {
          subUnitId,
          focusAreaIds: input.requestDomainIds,
        };
      }
      return { subUnitId };
    });
  }

  const created = await registerEmployee(payload);
  return {
    id: created.id,
    username: created.username,
    firstName: created.firstName,
    lastName: created.lastName,
  };
}

export async function registerAdminUser(
  input: AdminRegistrationInput,
): Promise<RegisteredUserRecord> {
  if (isMocksEnabled) {
    return {
      id: `usr-admin-${Date.now()}`,
      username: input.username,
      firstName: input.firstName,
      lastName: input.lastName,
    };
  }

  const created = await registerAdmin({
    username: input.username.trim(),
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    password: input.password,
  });

  return {
    id: created.id,
    username: created.username,
    firstName: created.firstName,
    lastName: created.lastName,
  };
}
