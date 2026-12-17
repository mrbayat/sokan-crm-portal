import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MOCK_SOKAN_USERS } from '@/features/auth';
import { resetSokanMockStore } from '@/test/handlers';
import { renderWithProviders } from '@/test/renderWithProviders';
import { NeedRequestsDatabasePage } from '../pages/NeedRequestsDatabasePage';

async function loginAsUsername(username: string) {
  const user = MOCK_SOKAN_USERS.find((u) => u.username === username)!;
  await fetch('/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: user.username, password: user.password }),
  });
}

describe('NeedRequestsDatabasePage', () => {
  beforeEach(() => {
    resetSokanMockStore();
  });

  it('lists all mock dossiers, filters by trackingCode, and shows برگشتی / عدم تأیید pills', async () => {
    await loginAsUsername('ops.eval');
    const d101 = await (await fetch('/api/v1/need-requests/d-101')).json();
    await fetch('/api/v1/need-requests/d-101/stages/evaluation-prioritization', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        finalOpinion: 'عدم تأیید جهت تست بانک اطلاعاتی.',
        actionResult: 'REJECT',
        lockVersion: d101.lockVersion,
      }),
    });

    await loginAsUsername('req.karimi');
    renderWithProviders(<NeedRequestsDatabasePage />);

    expect(await screen.findByText('DOM-PRV-1405-D01-000001')).toBeInTheDocument();
    expect(screen.getByText('DOM-IND-1405-D02-000002')).toBeInTheDocument();
    expect(screen.getByText('FOR-IND-1405-D03-000003')).toBeInTheDocument();
    expect(screen.getByText('عدم تأیید')).toBeInTheDocument();

    const user = userEvent.setup();
    const searchInput = screen.getByRole('searchbox');
    await user.type(searchInput, 'D02-000002');

    await waitFor(() => {
      expect(screen.getByText('DOM-IND-1405-D02-000002')).toBeInTheDocument();
      expect(screen.queryByText('DOM-PRV-1405-D01-000001')).not.toBeInTheDocument();
    });
  });

  it('triggers CSV export without error', async () => {
    await loginAsUsername('req.karimi');
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-csv');
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    renderWithProviders(<NeedRequestsDatabasePage />);
    expect(await screen.findByText('DOM-PRV-1405-D01-000001')).toBeInTheDocument();

    const user = userEvent.setup();
    const exportBtn = screen.getByRole('button', { name: /خروجی Excel/i });
    await user.click(exportBtn);

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    createObjectURL.mockRestore();
    revokeObjectURL.mockRestore();
  });
});
