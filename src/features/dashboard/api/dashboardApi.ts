import { queryOptions } from '@tanstack/react-query';
import { httpClient } from '@/shared/api/httpClient';
import { systemHealthSchema, type SystemHealth } from '../schemas/dashboardSchemas';

export const dashboardKeys = {
  all: ['dashboard'] as const,
  health: () => [...dashboardKeys.all, 'health'] as const,
};

export const healthQueryOptions = queryOptions({
  queryKey: dashboardKeys.health(),
  queryFn: async ({ signal }): Promise<SystemHealth> => {
    const raw = await httpClient.get<unknown>('/health', { signal });
    return systemHealthSchema.parse(raw);
  },
});
