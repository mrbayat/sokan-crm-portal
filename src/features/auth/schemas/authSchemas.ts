import { z } from 'zod';

// TODO(auth): Refactor auth schemas when final backend session/login contract is ready.
export const loginSchema = z.object({
  username: z.string().trim().min(3, 'validation.usernameMin'),
  password: z.string().min(8, 'validation.passwordMin'),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const authUserSchema = z.object({
  id: z.string().min(1),
  username: z.string().min(1),
  name: z.string().min(1),
});

export type AuthUser = z.infer<typeof authUserSchema>;
