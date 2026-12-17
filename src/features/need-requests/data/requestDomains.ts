export interface RequestDomainOption {
  id: string;
  code: string;
  label: string;
}

export const REQUEST_DOMAIN_OPTIONS: readonly RequestDomainOption[] = [
  { id: 'اشراف اطلاعاتی', code: 'D01', label: 'اشراف اطلاعاتی' },
  { id: 'موشکی', code: 'D02', label: 'موشکی' },
  { id: 'پدافند هوایی', code: 'D03', label: 'پدافند هوایی' },
  { id: 'جنگال', code: 'D04', label: 'جنگال' },
  { id: 'پهپاد', code: 'D05', label: 'پهپاد' },
  { id: 'هوایی', code: 'D06', label: 'هوایی' },
  { id: 'دریایی و دریابانی', code: 'D07', label: 'دریایی و دریابانی' },
  { id: 'آماد و مهندسی', code: 'D08', label: 'آماد و مهندسی' },
  { id: 'فضایی', code: 'D09', label: 'فضایی' },
  { id: 'آموزش', code: 'D10', label: 'آموزش' },
  { id: 'بهداشت و درمان', code: 'D11', label: 'بهداشت و درمان' },
];

export const DEFAULT_REQUEST_DOMAIN_ID = REQUEST_DOMAIN_OPTIONS[0]!.id;

const DOMAIN_CODE_BY_ID = new Map(REQUEST_DOMAIN_OPTIONS.map((domain) => [domain.id, domain.code]));

export function requestDomainTrackingCode(requestDomainId: string): string {
  return DOMAIN_CODE_BY_ID.get(requestDomainId) ?? 'D01';
}
