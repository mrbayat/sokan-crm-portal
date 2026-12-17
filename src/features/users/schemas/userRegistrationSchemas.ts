import { z } from 'zod';

const SIGNATURE_MAX_BYTES = 2 * 1024 * 1024;
const SIGNATURE_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export const userRegistrationSchema = z.object({
  firstName: z.string().trim().min(1, 'validation.required'),
  lastName: z.string().trim().min(1, 'validation.required'),
  organizationUnit: z.string().trim().min(1, 'validation.required'),
  positions: z.array(z.string().min(1)).min(1, 'validation.required'),
  requestDomainIds: z.array(z.string().min(1)),
  signatureFile: z
    .custom<File>((value) => value instanceof File, { message: 'validation.required' })
    .refine((file) => SIGNATURE_MIME_TYPES.has(file.type), {
      message: 'users.registration.signatureInvalidType',
    })
    .refine((file) => file.size <= SIGNATURE_MAX_BYTES, {
      message: 'users.registration.signatureTooLarge',
    }),
});

export type UserRegistrationInput = z.infer<typeof userRegistrationSchema>;

export const USER_SIGNATURE_ACCEPT = 'image/png,image/jpeg,image/webp';
export const USER_SIGNATURE_MAX_BYTES = SIGNATURE_MAX_BYTES;
