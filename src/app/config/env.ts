import { z } from 'zod';

const envSchema = z.object({
  VITE_API_BASE_URL: z.string().min(1).default('/api/v1'),
  VITE_APP_NAME: z.string().min(1).default('سُکان'),
  VITE_APP_VERSION: z.string().min(1).default('1.0.0'),
  VITE_DEFAULT_LOCALE: z.enum(['fa', 'en']).default('fa'),
  VITE_ENABLE_MOCKS: z.enum(['true', 'false']).optional(),
});

function parseEnv(): z.infer<typeof envSchema> {
  const result = envSchema.safeParse({
    VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL || undefined,
    VITE_APP_NAME: import.meta.env.VITE_APP_NAME || undefined,
    VITE_APP_VERSION: import.meta.env.VITE_APP_VERSION || undefined,
    VITE_DEFAULT_LOCALE: import.meta.env.VITE_DEFAULT_LOCALE || undefined,
    VITE_ENABLE_MOCKS: import.meta.env.VITE_ENABLE_MOCKS || undefined,
  });

  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid runtime environment configuration: ${formatted}`);
  }

  return result.data;
}

export const env = parseEnv();
export type AppEnv = typeof env;

export const isMocksEnabled =
  import.meta.env.VITE_ENABLE_MOCKS === 'true' ||
  (import.meta.env.DEV && import.meta.env.VITE_ENABLE_MOCKS !== 'false');
