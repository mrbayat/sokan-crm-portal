export interface LookupOption {
  id: string;
  label: string;
}

export interface OrganizationUnit extends LookupOption {
  canRegisterRequest: boolean | null;
  hasDomain: boolean | null;
}

export interface UnitPositionOption extends LookupOption {
  unitId: string;
  domainIds: readonly string[];
}

export const REQUEST_REGISTRATION_POSITION_ID = 'pos-request-registration';

export const ORGANIZATION_UNITS: readonly OrganizationUnit[] = [
  {
    id: 'unit-ops-office',
    label: 'اداره عملیات',
    canRegisterRequest: false,
    hasDomain: true,
  },
  {
    id: 'unit-plan',
    label: 'معاونت طرح و برنامه',
    canRegisterRequest: false,
    hasDomain: false,
  },
  {
    id: 'unit-tech-cmd',
    label: 'فرماندهی فنی',
    canRegisterRequest: true,
    hasDomain: false,
  },
  {
    id: 'unit-log-cmd',
    label: 'فرماندهی آماد و پشتیبانی',
    canRegisterRequest: null,
    hasDomain: null,
  },
  {
    id: 'unit-ict',
    label: 'معاونت فاوا',
    canRegisterRequest: null,
    hasDomain: null,
  },
  {
    id: 'unit-intel',
    label: 'معاونت اطلاعات',
    canRegisterRequest: null,
    hasDomain: null,
  },
  {
    id: 'unit-edu',
    label: 'معاونت آموزش',
    canRegisterRequest: null,
    hasDomain: null,
  },
  {
    id: 'unit-rnd',
    label: 'سازمان جهاد و خودکفایی',
    canRegisterRequest: true,
    hasDomain: false,
  },
  {
    id: 'unit-shipyard',
    label: 'مرکز ساخت شناوری',
    canRegisterRequest: null,
    hasDomain: null,
  },
];

export const USER_REGISTRATION_UNITS: readonly LookupOption[] = ORGANIZATION_UNITS.map(
  ({ id, label }) => ({ id, label }),
);

const EVAL_DOMAIN_IDS = [
  'domain-missile',
  'domain-air-defense',
  'domain-uav',
  'domain-air',
  'domain-navy',
] as const;

const COMPLIANCE_DOMAIN_IDS = [
  'domain-intel-oversight',
  'domain-ew',
  'domain-log-eng',
  'domain-space',
  'domain-training',
  'domain-health',
] as const;

export const USER_REGISTRATION_POSITIONS: readonly UnitPositionOption[] = [
  { id: 'pos-ops-dep', unitId: 'unit-ops-office', label: 'معاون عملیات', domainIds: [] },
  {
    id: 'pos-ops-eval',
    unitId: 'unit-ops-office',
    label: 'مدیر ارزیاب',
    domainIds: EVAL_DOMAIN_IDS,
  },
  {
    id: 'pos-ops-comp',
    unitId: 'unit-ops-office',
    label: 'مدیر انطباق',
    domainIds: COMPLIANCE_DOMAIN_IDS,
  },
  { id: 'pos-plan-dep', unitId: 'unit-plan', label: 'معاون طرح و برنامه', domainIds: [] },
  { id: 'pos-plan-build', unitId: 'unit-plan', label: 'مدیر ساخت طرح و برنامه', domainIds: [] },
  {
    id: 'pos-tech-log',
    unitId: 'unit-tech-cmd',
    label: 'فرماندهی آماد و پشتیبانی',
    domainIds: [],
  },
  { id: 'pos-tech-liaison', unitId: 'unit-tech-cmd', label: 'رابط فنی و تخصصی', domainIds: [] },
];

export const REQUEST_DOMAINS: readonly LookupOption[] = [
  { id: 'domain-intel-oversight', label: 'اشراف اطلاعاتی' },
  { id: 'domain-missile', label: 'موشکی' },
  { id: 'domain-air-defense', label: 'پدافند هوایی' },
  { id: 'domain-ew', label: 'جنگال' },
  { id: 'domain-uav', label: 'پهپاد' },
  { id: 'domain-air', label: 'هوایی' },
  { id: 'domain-navy', label: 'دریایی و دریابانی' },
  { id: 'domain-log-eng', label: 'آماد و مهندسی' },
  { id: 'domain-space', label: 'فضایی' },
  { id: 'domain-training', label: 'آموزش' },
  { id: 'domain-health', label: 'بهداشت و درمان' },
];

export function getPositionsForUnit(
  unitId: string | undefined,
  requestRegistrationLabel: string,
): LookupOption[] {
  if (!unitId) {
    return [];
  }
  const unit = ORGANIZATION_UNITS.find((item) => item.id === unitId);
  const positions = USER_REGISTRATION_POSITIONS.filter(
    (position) => position.unitId === unitId,
  ).map(({ id, label }) => ({ id, label }));
  if (unit?.canRegisterRequest === true) {
    positions.push({
      id: REQUEST_REGISTRATION_POSITION_ID,
      label: requestRegistrationLabel,
    });
  }
  return positions;
}

export function getDomainsForPositions(positionIds: readonly string[]): LookupOption[] {
  const domainIds = new Set<string>();
  for (const positionId of positionIds) {
    const position = USER_REGISTRATION_POSITIONS.find((item) => item.id === positionId);
    for (const domainId of position?.domainIds ?? []) {
      domainIds.add(domainId);
    }
  }
  return REQUEST_DOMAINS.filter((domain) => domainIds.has(domain.id));
}

export function resolvePositionSelection(
  previous: readonly string[],
  next: readonly string[],
): string[] {
  const added = next.filter((id) => !previous.includes(id));
  if (added.includes(REQUEST_REGISTRATION_POSITION_ID)) {
    return [REQUEST_REGISTRATION_POSITION_ID];
  }
  if (added.some((id) => id !== REQUEST_REGISTRATION_POSITION_ID)) {
    return next.filter((id) => id !== REQUEST_REGISTRATION_POSITION_ID);
  }
  return [...next];
}

export type RegistrationSelectionError =
  | 'positionNone'
  | 'positionNotInUnit'
  | 'positionExclusive'
  | 'domainNotForPosition'
  | 'domainRequired'
  | 'domainInvalid';

export function validateRegistrationSelection(input: {
  organizationUnit: string;
  positions: readonly string[];
  requestDomainIds: readonly string[];
  requestRegistrationLabel: string;
}): RegistrationSelectionError | null {
  const allowed = getPositionsForUnit(input.organizationUnit, input.requestRegistrationLabel);
  if (allowed.length === 0) {
    return 'positionNone';
  }
  const allowedIds = new Set(allowed.map((item) => item.id));
  if (input.positions.some((id) => !allowedIds.has(id))) {
    return 'positionNotInUnit';
  }

  const hasRequestRegistration = input.positions.includes(REQUEST_REGISTRATION_POSITION_ID);
  const hasOtherPosition = input.positions.some((id) => id !== REQUEST_REGISTRATION_POSITION_ID);
  if (hasRequestRegistration && hasOtherPosition) {
    return 'positionExclusive';
  }
  if (hasRequestRegistration && input.requestDomainIds.length > 0) {
    return 'domainNotForPosition';
  }

  const loadedDomains = getDomainsForPositions(input.positions);
  const loadedIds = new Set(loadedDomains.map((item) => item.id));
  if (input.requestDomainIds.some((id) => !loadedIds.has(id))) {
    return 'domainInvalid';
  }
  if (loadedDomains.length > 0 && input.requestDomainIds.length === 0) {
    return 'domainRequired';
  }
  if (loadedDomains.length === 0 && input.requestDomainIds.length > 0) {
    return 'domainNotForPosition';
  }
  return null;
}
