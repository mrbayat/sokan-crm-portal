import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '@/shared/api/httpClient';
import { uploadSignatureFile } from './userRegistrationApi';

export type UserRole = 'admin' | 'employee';
export type UserStatus = 'active' | 'inactive';

export interface ApiEmployeeSubUnit {
  subUnitId: string;
  focusAreaIds: string[];
}

export interface ApiEmployeeDetails {
  signatureFileId: string;
  unitId: string;
  registrationAccess: boolean;
  subUnits: ApiEmployeeSubUnit[];
}

export interface ApiUserDetails {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  status: UserStatus;
  role: UserRole;
  createdAt: string;
  createdBy: string;
  lastLoginAt: string | null;
  lastLogoutAt: string | null;
  mustChangePassword: boolean;
  editedAt: string | null;
  editedBy: string | null;
  employee: ApiEmployeeDetails | null;
}

export interface UsersListResponse {
  items: ApiUserDetails[];
  page: number;
  pageSize: number;
  total: number;
}

export interface ListUsersParams {
  page?: number;
  pageSize?: number;
  status?: UserStatus | undefined;
  username?: string | undefined;
  firstName?: string | undefined;
  lastName?: string | undefined;
}

export interface EditUserInput {
  id: string;
  firstName?: string;
  lastName?: string;
  signatureFile?: File | undefined;
}

export const usersKeys = {
  all: ['users'] as const,
  list: (params: ListUsersParams) => [...usersKeys.all, 'list', params] as const,
  detail: (id: string) => [...usersKeys.all, 'detail', id] as const,
};

function buildUsersQueryString(params: ListUsersParams): string {
  const search = new URLSearchParams();
  if (params.page) search.set('page', String(params.page));
  if (params.pageSize) search.set('pageSize', String(params.pageSize));
  if (params.status) search.set('status', params.status);
  if (params.username?.trim()) search.set('username', params.username.trim());
  if (params.firstName?.trim()) search.set('firstName', params.firstName.trim());
  if (params.lastName?.trim()) search.set('lastName', params.lastName.trim());
  const qs = search.toString();
  return qs ? `/users?${qs}` : '/users';
}

export function usersListQueryOptions(params: ListUsersParams) {
  return queryOptions({
    queryKey: usersKeys.list(params),
    queryFn: async ({ signal }): Promise<UsersListResponse> => {
      return httpClient.get<UsersListResponse>(buildUsersQueryString(params), { signal });
    },
  });
}

export function useUsersListQuery(params: ListUsersParams) {
  return useQuery(usersListQueryOptions(params));
}

export function userDetailQueryOptions(id: string | undefined) {
  return queryOptions({
    queryKey: usersKeys.detail(id ?? ''),
    queryFn: async ({ signal }): Promise<ApiUserDetails> => {
      return httpClient.get<ApiUserDetails>(`/users/${id}`, { signal });
    },
    enabled: Boolean(id),
  });
}

export function useUserDetailQuery(id: string | undefined) {
  return useQuery(userDetailQueryOptions(id));
}

export function useEditUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, firstName, lastName, signatureFile }: EditUserInput) => {
      let signatureFileId: string | undefined;
      if (signatureFile) {
        const uploaded = await uploadSignatureFile(signatureFile);
        signatureFileId = uploaded.id;
      }

      const payload: Record<string, string> = {};
      if (firstName !== undefined) payload.firstName = firstName.trim();
      if (lastName !== undefined) payload.lastName = lastName.trim();
      if (signatureFileId !== undefined) payload.signatureFileId = signatureFileId;

      return httpClient.patch<ApiUserDetails>(`/users/${id}`, payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: usersKeys.all });
    },
  });
}

export function useActivateUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      return httpClient.post<ApiUserDetails>(`/users/${id}/activate`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: usersKeys.all });
    },
  });
}

export function useDeactivateUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      return httpClient.post<ApiUserDetails>(`/users/${id}/deactivate`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: usersKeys.all });
    },
  });
}

export function useDeleteUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await httpClient.delete<void>(`/users/${id}`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: usersKeys.all });
    },
  });
}

export function useResetUserPasswordMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, newPassword }: { id: string; newPassword: string }) => {
      return httpClient.post<ApiUserDetails>(`/users/${id}/password`, { newPassword });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: usersKeys.all });
    },
  });
}
