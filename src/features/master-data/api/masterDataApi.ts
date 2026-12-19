import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '@/shared/api/httpClient';
import type { MasterDataKey } from '../config/masterDataCatalog';
import type {
  MasterDataFormValues,
  MasterDataStatus,
  PurchaseType,
} from '../schemas/masterDataSchemas';

export interface MasterDataItem {
  id: string;
  name: string;
  abbreviation?: string;
  purchaseType?: PurchaseType;
  status: MasterDataStatus;
  createdAt: string;
  editedAt: string | null;
}

export const masterDataKeys = {
  all: ['master-data'] as const,
  list: (key: MasterDataKey) => [...masterDataKeys.all, key, 'list'] as const,
};

export function masterDataListQueryOptions(key: MasterDataKey, endpoint: string) {
  return queryOptions({
    queryKey: masterDataKeys.list(key),
    queryFn: async ({ signal }): Promise<MasterDataItem[]> => {
      const response = await httpClient.get<{ items: MasterDataItem[] }>(endpoint, { signal });
      return response.items;
    },
  });
}

export function useMasterDataListQuery(key: MasterDataKey, endpoint: string) {
  return useQuery(masterDataListQueryOptions(key, endpoint));
}

export function useCreateMasterDataMutation(key: MasterDataKey, endpoint: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: MasterDataFormValues): Promise<MasterDataItem> => {
      return httpClient.post<MasterDataItem>(endpoint, input);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: masterDataKeys.list(key) });
    },
  });
}

export function useUpdateMasterDataMutation(key: MasterDataKey, endpoint: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: string;
      input: MasterDataFormValues;
    }): Promise<MasterDataItem> => {
      return httpClient.patch<MasterDataItem>(`${endpoint}/${id}`, input);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: masterDataKeys.list(key) });
    },
  });
}

export function useDeleteMasterDataMutation(key: MasterDataKey, endpoint: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      await httpClient.delete<void>(`${endpoint}/${id}`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: masterDataKeys.list(key) });
    },
  });
}
