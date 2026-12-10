import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { httpClient } from '@/shared/api/httpClient';
import {
  needRequestDossierSchema,
  needRequestLookupsSchema,
  type CreateNeedRequestInput,
  type NeedRequestDossier,
  type NeedRequestLookups,
  type StageDecisionInput,
} from '../schemas/needRequestSchemas';

export const needRequestKeys = {
  all: ['need-requests'] as const,
  list: () => [...needRequestKeys.all, 'list'] as const,
  detail: (id: string) => [...needRequestKeys.all, 'detail', id] as const,
  lookups: () => [...needRequestKeys.all, 'lookups'] as const,
};

const needRequestListSchema = z.array(needRequestDossierSchema);

export const needRequestsListQueryOptions = queryOptions({
  queryKey: needRequestKeys.list(),
  queryFn: async ({ signal }): Promise<NeedRequestDossier[]> => {
    const raw = await httpClient.get<unknown>('/need-requests', { signal });
    return needRequestListSchema.parse(raw);
  },
});

export function needRequestDetailQueryOptions(id: string) {
  return queryOptions({
    queryKey: needRequestKeys.detail(id),
    queryFn: async ({ signal }): Promise<NeedRequestDossier> => {
      const raw = await httpClient.get<unknown>(`/need-requests/${id}`, { signal });
      return needRequestDossierSchema.parse(raw);
    },
    enabled: Boolean(id),
  });
}

export const needRequestLookupsQueryOptions = queryOptions({
  queryKey: needRequestKeys.lookups(),
  queryFn: async ({ signal }): Promise<NeedRequestLookups> => {
    const raw = await httpClient.get<unknown>('/lookups/need-request-options', { signal });
    return needRequestLookupsSchema.parse(raw);
  },
  staleTime: 10 * 60_000,
});

export function useCreateNeedRequestMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateNeedRequestInput): Promise<NeedRequestDossier> => {
      const raw = await httpClient.post<unknown>('/need-requests', input);
      return needRequestDossierSchema.parse(raw);
    },
    onSuccess: (created) => {
      queryClient.setQueryData<NeedRequestDossier[]>(needRequestKeys.list(), (prev) =>
        prev ? [created, ...prev] : [created],
      );
      queryClient.setQueryData(needRequestKeys.detail(created.id), created);
      void queryClient.invalidateQueries({ queryKey: needRequestKeys.list() });
    },
  });
}

export function useSubmitStageDecisionMutation(dossierId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: StageDecisionInput): Promise<NeedRequestDossier> => {
      const raw = await httpClient.post<unknown>(`/need-requests/${dossierId}/decisions`, input);
      return needRequestDossierSchema.parse(raw);
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(needRequestKeys.detail(updated.id), updated);
      queryClient.setQueryData<NeedRequestDossier[]>(needRequestKeys.list(), (prev) =>
        prev ? prev.map((d) => (d.id === updated.id ? updated : d)) : [updated],
      );
      void queryClient.invalidateQueries({ queryKey: needRequestKeys.list() });
    },
  });
}
