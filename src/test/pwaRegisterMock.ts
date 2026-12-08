import { vi } from 'vitest';

export function useRegisterSW() {
  return {
    needRefresh: [false, vi.fn()] as const,
    offlineReady: [false, vi.fn()] as const,
    updateServiceWorker: vi.fn(),
  };
}
