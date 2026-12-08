import { z } from 'zod';

// TODO(auth): Refactor auth schemas when final backend session/login contract is ready.
export const loginSchema = z.object({
  email: z.string().trim().email('validation.emailInvalid'),
  password: z.string().min(8, 'validation.passwordMin'),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const authUserSchema = z.object({
  id: z.string().min(1),
  email: z.string().email(),
  name: z.string().min(1),
});

export type AuthUser = z.infer<typeof authUserSchema>;
