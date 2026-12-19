import { z } from 'zod';
import type { MasterDataResourceConfig } from '../config/masterDataCatalog';

const ABBREVIATION_REGEX = /^[a-zA-Z][a-zA-Z0-9_-]*$/;

export const masterDataStatusSchema = z.enum(['active', 'inactive']);
export const purchaseTypeSchema = z.enum(['domestic', 'foreign']);

export type MasterDataStatus = z.infer<typeof masterDataStatusSchema>;
export type PurchaseType = z.infer<typeof purchaseTypeSchema>;

export interface MasterDataFormValues {
  name: string;
  abbreviation?: string | undefined;
  purchaseType?: PurchaseType | undefined;
  status: MasterDataStatus;
}

export function buildMasterDataSchema(resource: MasterDataResourceConfig) {
  return z.object({
    name: z.string().trim().min(1, 'validation.required').max(120),
    abbreviation: resource.hasAbbreviation
      ? z
          .string()
          .trim()
          .min(1, 'validation.required')
          .max(32)
          .regex(ABBREVIATION_REGEX, 'masterData.validation.abbreviationInvalid')
      : z.string().optional(),
    purchaseType: resource.hasPurchaseType ? purchaseTypeSchema : purchaseTypeSchema.optional(),
    status: masterDataStatusSchema.default('active'),
  });
}
