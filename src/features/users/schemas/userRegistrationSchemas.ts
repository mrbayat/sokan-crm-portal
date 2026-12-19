import { z } from 'zod';

const SIGNATURE_MIN_BYTES = 100;
const SIGNATURE_MAX_BYTES = 1 * 1024 * 1024;
const SIGNATURE_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const USERNAME_REGEX = /^[a-zA-Z0-9]+([._-][a-zA-Z0-9]+)*$/;

export const adminRegistrationSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'validation.usernameMin')
    .max(64)
    .regex(USERNAME_REGEX, 'users.registration.usernameInvalid'),
  password: z
    .string()
    .min(8, 'validation.passwordMin')
    .max(128)
    .refine((value) => /[a-zA-Z]/.test(value) && /\d/.test(value), {
      message: 'users.registration.passwordPolicy',
    }),
  firstName: z.string().trim().min(1, 'validation.required').max(100),
  lastName: z.string().trim().min(1, 'validation.required').max(100),
});

export type AdminRegistrationInput = z.infer<typeof adminRegistrationSchema>;

export const userRegistrationSchema = adminRegistrationSchema.extend({
  organizationUnit: z.string().trim().min(1, 'validation.required'),
  positions: z.array(z.string().min(1)).min(1, 'validation.required'),
  requestDomainIds: z.array(z.string().min(1)),
  signatureFile: z
    .custom<File>((value) => value instanceof File, { message: 'validation.required' })
    .refine((file) => SIGNATURE_MIME_TYPES.has(file.type), {
      message: 'users.registration.signatureInvalidType',
    })
    .refine((file) => file.size >= SIGNATURE_MIN_BYTES, {
      message: 'users.registration.signatureTooSmall',
    })
    .refine((file) => file.size <= SIGNATURE_MAX_BYTES, {
      message: 'users.registration.signatureTooLarge',
    }),
});

export type UserRegistrationInput = z.infer<typeof userRegistrationSchema>;

export const USER_SIGNATURE_ACCEPT = 'image/png,image/jpeg,image/webp';
export const USER_SIGNATURE_MIN_BYTES = SIGNATURE_MIN_BYTES;
export const USER_SIGNATURE_MAX_BYTES = SIGNATURE_MAX_BYTES;
