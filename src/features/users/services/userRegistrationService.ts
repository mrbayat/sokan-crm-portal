import {
  USER_REGISTRATION_POSITIONS,
  USER_REGISTRATION_UNITS,
} from '../data/userRegistrationLookups';
import type { UserRegistrationInput } from '../schemas/userRegistrationSchemas';

export interface RegisteredUserRecord {
  id: string;
  firstName: string;
  lastName: string;
  organizationUnit: string;
  organizationUnitLabel: string;
  position: string;
  positionLabel: string;
  signatureFileName: string;
  signatureMimeType: string;
  signatureSizeBytes: number;
  createdAt: string;
}

export async function registerUser(input: UserRegistrationInput): Promise<RegisteredUserRecord> {
  const unitLabel =
    USER_REGISTRATION_UNITS.find((unit) => unit.id === input.organizationUnit)?.label ??
    input.organizationUnit;
  const positionLabel =
    USER_REGISTRATION_POSITIONS.find((position) => position.id === input.position)?.label ??
    input.position;

  return {
    id: `usr-reg-${Date.now()}`,
    firstName: input.firstName,
    lastName: input.lastName,
    organizationUnit: input.organizationUnit,
    organizationUnitLabel: unitLabel,
    position: input.position,
    positionLabel,
    signatureFileName: input.signatureFile.name,
    signatureMimeType: input.signatureFile.type,
    signatureSizeBytes: input.signatureFile.size,
    createdAt: new Date().toISOString(),
  };
}
