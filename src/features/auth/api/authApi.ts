import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { purgeClientCaches } from '@/app/providers/queryClient';
import { httpClient } from '@/shared/api/httpClient';
import { authUserSchema, type AuthUser, type LoginInput } from '../schemas/authSchemas';

export const authKeys = {
  all: ['auth'] as const,
  session: () => [...authKeys.all, 'session'] as const,
};

// TODO(auth): Refactor auth endpoints when final HttpOnly cookie session endpoints are confirmed.
export const sessionQueryOptions = queryOptions({
  queryKey: authKeys.session(),
  queryFn: async ({ signal }): Promise<AuthUser | null> => {
    try {
      const raw = await httpClient.get<unknown>('/auth/me', {
        signal,
        skipUnauthorizedHook: true,
      });
      return authUserSchema.parse(raw);
    } catch {
      return null;
    }
  },
  retry: false,
});

export function useLoginMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: LoginInput): Promise<AuthUser> => {
      const raw = await httpClient.post<unknown>('/auth/login', input, {
        skipUnauthorizedHook: true,
      });
      const candidate =
        typeof raw === 'object' && raw !== null && 'user' in raw
          ? (raw as { user: unknown }).user
          : raw;
      return authUserSchema.parse(candidate);
    },
    onSuccess: (user) => {
      queryClient.setQueryData(authKeys.session(), user);
    },
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (): Promise<void> => {
      await httpClient.post<void>('/auth/logout', undefined, {
        skipUnauthorizedHook: true,
      });
    },
    onSettled: async () => {
      await purgeClientCaches(queryClient);
    },
  });
}
