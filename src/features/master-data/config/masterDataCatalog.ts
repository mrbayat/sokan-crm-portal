export type MasterDataKey =
  | 'supplier-types'
  | 'identification-sources'
  | 'approval-levels'
  | 'operating-sites'
  | 'focus-areas';

export interface MasterDataResourceConfig {
  key: MasterDataKey;
  endpoint: string;
  labelKey: string;
  descriptionKey: string;
  hasAbbreviation: boolean;
  hasPurchaseType: boolean;
}

export const MASTER_DATA_RESOURCES: readonly MasterDataResourceConfig[] = [
  {
    key: 'supplier-types',
    endpoint: '/supplier-types',
    labelKey: 'masterData.resources.supplierTypes.label',
    descriptionKey: 'masterData.resources.supplierTypes.description',
    hasAbbreviation: true,
    hasPurchaseType: true,
  },
  {
    key: 'identification-sources',
    endpoint: '/identification-sources',
    labelKey: 'masterData.resources.identificationSources.label',
    descriptionKey: 'masterData.resources.identificationSources.description',
    hasAbbreviation: false,
    hasPurchaseType: false,
  },
  {
    key: 'approval-levels',
    endpoint: '/approval-levels',
    labelKey: 'masterData.resources.approvalLevels.label',
    descriptionKey: 'masterData.resources.approvalLevels.description',
    hasAbbreviation: false,
    hasPurchaseType: false,
  },
  {
    key: 'operating-sites',
    endpoint: '/operating-sites',
    labelKey: 'masterData.resources.operatingSites.label',
    descriptionKey: 'masterData.resources.operatingSites.description',
    hasAbbreviation: false,
    hasPurchaseType: false,
  },
  {
    key: 'focus-areas',
    endpoint: '/focus-areas',
    labelKey: 'masterData.resources.focusAreas.label',
    descriptionKey: 'masterData.resources.focusAreas.description',
    hasAbbreviation: true,
    hasPurchaseType: false,
  },
] as const;
