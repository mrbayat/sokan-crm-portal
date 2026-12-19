import { queryOptions, useQuery } from '@tanstack/react-query';
import { isMocksEnabled } from '@/app/config/env';
import { httpClient } from '@/shared/api/httpClient';

export interface ApiSubUnit {
  id: string;
  name: string;
  hasFocusArea: boolean;
  status: string;
}

export interface ApiUnit {
  id: string;
  name: string;
  description: string | null;
  status: string;
  registrationAllowed: boolean;
  hasFocusArea: boolean;
  subUnits: ApiSubUnit[];
}

export interface ApiFocusArea {
  id: string;
  name: string;
  abbreviation: string;
  status: string;
}

export interface ApiFileResponse {
  id: string;
  category: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface RegisterEmployeeSubUnitPayload {
  subUnitId: string;
  focusAreaIds?: string[];
}

export interface RegisterAdminPayload {
  username: string;
  firstName: string;
  lastName: string;
  password: string;
}

export interface RegisterEmployeePayload extends RegisterAdminPayload {
  signatureFileId: string;
  unitId: string;
  registrationAccess?: boolean;
  subUnits?: RegisterEmployeeSubUnitPayload[];
}

export interface ApiUserResponse {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  status: string;
  role: string;
}

export const userRegistrationKeys = {
  all: ['user-registration'] as const,
  units: () => [...userRegistrationKeys.all, 'units'] as const,
  focusAreas: () => [...userRegistrationKeys.all, 'focus-areas'] as const,
};

const useLiveBackend = !isMocksEnabled && import.meta.env.MODE !== 'test';

export const activeUnitsQueryOptions = queryOptions({
  queryKey: userRegistrationKeys.units(),
  queryFn: async ({ signal }): Promise<ApiUnit[]> => {
    const response = await httpClient.get<{ items: ApiUnit[] }>('/units?status=active', {
      signal,
    });
    return response.items;
  },
  enabled: useLiveBackend,
});

export const activeFocusAreasQueryOptions = queryOptions({
  queryKey: userRegistrationKeys.focusAreas(),
  queryFn: async ({ signal }): Promise<ApiFocusArea[]> => {
    const response = await httpClient.get<{ items: ApiFocusArea[] }>('/focus-areas?status=active', {
      signal,
    });
    return response.items;
  },
  enabled: useLiveBackend,
});

export function useActiveUnitsQuery() {
  return useQuery(activeUnitsQueryOptions);
}

export function useActiveFocusAreasQuery() {
  return useQuery(activeFocusAreasQueryOptions);
}

export async function uploadSignatureFile(file: File): Promise<ApiFileResponse> {
  const formData = new FormData();
  formData.append('category', 'signature');
  formData.append('file', file);
  return httpClient.post<ApiFileResponse>('/files', formData);
}

export async function registerEmployee(payload: RegisterEmployeePayload): Promise<ApiUserResponse> {
  return httpClient.post<ApiUserResponse>('/users/employees', payload);
}

export async function registerAdmin(payload: RegisterAdminPayload): Promise<ApiUserResponse> {
  return httpClient.post<ApiUserResponse>('/users/admins', payload);
}
