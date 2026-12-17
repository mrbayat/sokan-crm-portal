import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MOCK_SOKAN_USERS } from '@/features/auth';
import { resetSokanMockStore } from '@/test/handlers';
import { renderWithProviders } from '@/test/renderWithProviders';
import { DocumentsCenterPage } from '../pages/DocumentsCenterPage';

async function loginAsUsername(username: string) {
  const user = MOCK_SOKAN_USERS.find((u) => u.username === username)!;
  await fetch('/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: user.username, password: user.password }),
  });
}

describe('DocumentsCenterPage', () => {
  beforeEach(() => {
    resetSokanMockStore();
  });

  it('lists mock attachments across dossiers and filters by file extension group', async () => {
    await loginAsUsername('req.karimi');
    renderWithProviders(<DocumentsCenterPage />);

    expect(await screen.findByText('مشخصات_فنی_اولیه_پایش_شناور.pdf')).toBeInTheDocument();
    expect(screen.getByText('طرح_پوشش_مخابراتی_ساحلی.pdf')).toBeInTheDocument();

    const user = userEvent.setup();
    const xlsTiles = screen.getAllByRole('button', { name: /Excel/i });
    await user.click(xlsTiles[0]!);

    await waitFor(() => {
      expect(screen.queryByText('مشخصات_فنی_اولیه_پایش_شناور.pdf')).not.toBeInTheDocument();
    });

    const pdfTiles = screen.getAllByRole('button', { name: /PDF/i });
    await user.click(pdfTiles[0]!);

    expect(await screen.findByText('مشخصات_فنی_اولیه_پایش_شناور.pdf')).toBeInTheDocument();
  });

  it('triggers file download when download button is clicked', async () => {
    await loginAsUsername('req.karimi');
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-file');
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    renderWithProviders(<DocumentsCenterPage />);
    expect(await screen.findByText('مشخصات_فنی_اولیه_پایش_شناور.pdf')).toBeInTheDocument();

    const user = userEvent.setup();
    const downloadButtons = screen.getAllByRole('button', { name: /دریافت|دانلود|Download/i });
    await user.click(downloadButtons[0]!);

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    createObjectURL.mockRestore();
    revokeObjectURL.mockRestore();
  });
});
