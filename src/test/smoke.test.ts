import { describe, expect, it } from 'vitest';

describe('Phase 1 test harness', () => {
  it('intercepts requests via MSW and resolves health check', async () => {
    const res = await fetch('/api/v1/health');
    const data = (await res.json()) as { status: string };
    expect(res.ok).toBe(true);
    expect(data.status).toBe('ok');
  });
});
