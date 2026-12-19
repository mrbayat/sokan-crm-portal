import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { purgeClientCaches } from '@/app/providers/queryClient';
import { httpClient } from '@/shared/api/httpClient';
import {
  authUserSchema,
  type AuthUser,
  type ChangePasswordInput,
  type LoginInput,
  type UpdateProfileInput,
} from '../schemas/authSchemas';
import { clearStoredAuthUser, saveStoredAuthUser } from '../utils/authStorage';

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
      const user = authUserSchema.parse(raw);
      saveStoredAuthUser(user);
      return user;
    } catch {
      clearStoredAuthUser();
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
      saveStoredAuthUser(user);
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

export function useChangePasswordMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: ChangePasswordInput): Promise<AuthUser> => {
      const raw = await httpClient.post<unknown>('/auth/password', input, {
        skipUnauthorizedHook: true,
      });
      const candidate =
        typeof raw === 'object' && raw !== null && 'user' in raw
          ? (raw as { user: unknown }).user
          : raw;
      return authUserSchema.parse(candidate);
    },
    onSuccess: (user) => {
      saveStoredAuthUser(user);
      queryClient.setQueryData(authKeys.session(), user);
    },
  });
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateProfileInput): Promise<AuthUser> => {
      const raw = await httpClient.patch<unknown>('/auth/me', input);
      return authUserSchema.parse(raw);
    },
    onSuccess: (user) => {
      saveStoredAuthUser(user);
      queryClient.setQueryData(authKeys.session(), user);
    },
  });
}
