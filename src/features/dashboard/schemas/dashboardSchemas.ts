import { z } from 'zod';

export const systemHealthSchema = z.object({
  status: z.string().min(1),
});

export type SystemHealth = z.infer<typeof systemHealthSchema>;
