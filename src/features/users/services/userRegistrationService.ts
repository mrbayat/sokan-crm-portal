import {
  REQUEST_DOMAINS,
  REQUEST_REGISTRATION_POSITION_ID,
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
  positions: string[];
  positionLabels: string[];
  requestDomainIds: string[];
  requestDomainLabels: string[];
  signatureFileName: string;
  signatureMimeType: string;
  signatureSizeBytes: number;
  createdAt: string;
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

export async function registerUser(input: UserRegistrationInput): Promise<RegisteredUserRecord> {
  const unitLabel =
    USER_REGISTRATION_UNITS.find((unit) => unit.id === input.organizationUnit)?.label ??
    input.organizationUnit;

  return {
    id: `usr-reg-${Date.now()}`,
    firstName: input.firstName,
    lastName: input.lastName,
    organizationUnit: input.organizationUnit,
    organizationUnitLabel: unitLabel,
    positions: input.positions,
    positionLabels: input.positions.map(positionLabel),
    requestDomainIds: input.requestDomainIds,
    requestDomainLabels: labelsFor(input.requestDomainIds, REQUEST_DOMAINS),
    signatureFileName: input.signatureFile.name,
    signatureMimeType: input.signatureFile.type,
    signatureSizeBytes: input.signatureFile.size,
    createdAt: new Date().toISOString(),
  };
}
