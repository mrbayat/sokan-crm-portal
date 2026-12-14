import { z } from 'zod';

export const sokanRoleCodeSchema = z.enum([
  'ROLE_APPLICANT_UNIT',
  'ROLE_OPERATIONS_DEP',
  'ROLE_OPS_EVAL_MGR',
  'ROLE_OPS_COMPLIANCE_MGR',
  'ROLE_PLAN_BUDGET_DEP',
  'ROLE_PLAN_MGR',
  'ROLE_LOGISTICS_CMD',
  'ROLE_RND_ORG',
  'ROLE_LOGISTICS_DEP',
]);

export type SokanRoleCode = z.infer<typeof sokanRoleCodeSchema>;

export const loginSchema = z.object({
  username: z.string().trim().min(3, 'validation.usernameMin'),
  password: z.string().min(8, 'validation.passwordMin'),
});

export type LoginInput = z.infer<typeof loginSchema>;

const rawAuthUserSchema = z.object({
  id: z.string().min(1).optional(),
  userId: z.string().min(1).optional(),
  username: z.string().min(1),
  name: z.string().min(1).optional(),
  fullName: z.string().min(1).optional(),
  personnelCode: z.string().optional(),
  rankAndTitle: z.string().optional(),
  roleCode: sokanRoleCodeSchema.optional(),
  roleLabel: z.string().optional(),
  organizationUnit: z.string().optional(),
  signatureImageUrl: z.string().optional(),
});

export const authUserSchema = rawAuthUserSchema
  .refine((u) => Boolean(u.userId ?? u.id), { message: 'User id is required' })
  .refine((u) => Boolean(u.fullName ?? u.name), { message: 'User name is required' })
  .transform((u) => {
    const resolvedId = u.userId ?? u.id ?? '';
    const resolvedName = u.fullName ?? u.name ?? u.username;
    return {
      id: resolvedId,
      userId: resolvedId,
      username: u.username,
      name: resolvedName,
      fullName: resolvedName,
      personnelCode: u.personnelCode ?? '101001',
      rankAndTitle: u.rankAndTitle ?? '',
      roleCode: u.roleCode ?? ('ROLE_APPLICANT_UNIT' as SokanRoleCode),
      roleLabel: u.roleLabel ?? 'یگان متقاضی',
      organizationUnit: u.organizationUnit ?? 'یگان ۱',
      signatureImageUrl: u.signatureImageUrl ?? '',
    };
  });

export type AuthUser = z.infer<typeof authUserSchema>;
