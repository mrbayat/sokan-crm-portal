import { QueryClient } from '@tanstack/react-query';
import { clearStoredAuthUser } from '@/features/auth/utils/authStorage';
import { useUiStore } from '@/shared/stores/uiStore';

export async function purgeClientCaches(queryClient: QueryClient): Promise<void> {
  await queryClient.cancelQueries();
  queryClient.removeQueries({
    predicate: (query) => query.queryKey[0] !== 'auth',
  });
  queryClient.setQueryData(['auth', 'session'], null);
  clearStoredAuthUser();
  useUiStore.getState().resetTransientUi();
  if (typeof window !== 'undefined' && 'caches' in window) {
    const cacheKeys = await window.caches.keys();
    await Promise.all(cacheKeys.map((key) => window.caches.delete(key)));
  }
}

export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}
