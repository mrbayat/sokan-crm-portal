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

/** Roles whose UI copy uses «معاونت» instead of «کارشناس» on finalOpinion. */
export const DEPUTY_ROLE_CODES = new Set<SokanRoleCode>([
  'ROLE_OPERATIONS_DEP',
  'ROLE_PLAN_BUDGET_DEP',
]);

export function isDeputyRole(roleCode: SokanRoleCode): boolean {
  return DEPUTY_ROLE_CODES.has(roleCode);
}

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
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  role: z.string().min(1).optional(),
  mustChangePassword: z.boolean().optional(),
  personnelCode: z.string().optional(),
  rankAndTitle: z.string().optional(),
  roleCode: sokanRoleCodeSchema.optional(),
  roleLabel: z.string().optional(),
  organizationUnit: z.string().optional(),
  signatureImageUrl: z.string().optional(),
});

export const authUserSchema = rawAuthUserSchema
  .refine((u) => Boolean(u.userId ?? u.id), { message: 'User id is required' })
  .refine((u) => Boolean(u.fullName ?? u.name ?? u.firstName ?? u.lastName), {
    message: 'User name is required',
  })
  .transform((u) => {
    const resolvedId = u.userId ?? u.id ?? '';
    const combinedName = [u.firstName, u.lastName].filter(Boolean).join(' ').trim();
    const resolvedName = u.fullName ?? u.name ?? (combinedName || u.username);
    const defaultRoleLabel = u.role === 'admin' ? 'مدیر سیستم' : 'یگان متقاضی';
    return {
      id: resolvedId,
      userId: resolvedId,
      username: u.username,
      name: resolvedName,
      fullName: resolvedName,
      firstName: u.firstName ?? resolvedName.split(' ')[0] ?? resolvedName,
      lastName: u.lastName ?? resolvedName.split(' ').slice(1).join(' '),
      role: (u.role === 'admin' ? 'admin' : 'employee') as 'admin' | 'employee',
      mustChangePassword: u.mustChangePassword ?? false,
      personnelCode: u.personnelCode ?? '101001',
      rankAndTitle: u.rankAndTitle ?? '',
      roleCode: u.roleCode ?? ('ROLE_APPLICANT_UNIT' as SokanRoleCode),
      roleLabel: u.roleLabel ?? defaultRoleLabel,
      organizationUnit: u.organizationUnit ?? 'یگان ۱',
      signatureImageUrl: u.signatureImageUrl ?? '',
    };
  });

export type AuthUser = z.infer<typeof authUserSchema>;

export function isAdminUser(user: AuthUser | null | undefined): boolean {
  return user?.role === 'admin';
}

export const changePasswordBaseSchema = z.object({
  currentPassword: z.string().min(1, 'validation.required').max(128),
  newPassword: z
    .string()
    .min(8, 'validation.passwordMin')
    .max(128)
    .refine((value) => /[a-zA-Z]/.test(value) && /\d/.test(value), {
      message: 'users.registration.passwordPolicy',
    }),
});

export const changePasswordSchema = changePasswordBaseSchema.refine(
  (data) => data.newPassword !== data.currentPassword,
  {
    path: ['newPassword'],
    message: 'auth.passwordUnchanged',
  },
);

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const updateProfileSchema = z.object({
  firstName: z.string().trim().min(1, 'validation.required').max(100),
  lastName: z.string().trim().min(1, 'validation.required').max(100),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
