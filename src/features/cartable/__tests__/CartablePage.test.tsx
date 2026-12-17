import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { MOCK_SOKAN_USERS } from '@/features/auth';
import { resetSokanMockStore } from '@/test/handlers';
import { renderWithProviders } from '@/test/renderWithProviders';
import { CartablePage } from '../pages/CartablePage';
import { useRejectionAlarmStore } from '../state/rejectionAlarmStore';

async function loginAsUsername(username: string) {
  const user = MOCK_SOKAN_USERS.find((u) => u.username === username)!;
  await fetch('/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: user.username, password: user.password }),
  });
  return user;
}

describe('CartablePage role tabs, scoping, search, and rejection alarm', () => {
  beforeEach(() => {
    resetSokanMockStore();
    useRejectionAlarmStore.getState().reset();
  });

  it('renders requester tabs and shows d-103 (DOCUMENT_COMPLETION) in awaitingMe for req.karimi', async () => {
    await loginAsUsername('req.karimi');
    renderWithProviders(<CartablePage />, { initialEntries: ['/cartable'] });

    expect((await screen.findAllByText('FOR-IND-1405-D03-000003')).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /در انتظار اقدام/ }).length).toBeGreaterThan(0);
    expect(
      screen.getAllByRole('button', { name: /درخواست‌های مرتبط با واحد من/ }).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /تأییدشده/ }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /برگشتی \/ عدم تأیید/ }).length).toBeGreaterThan(
      0,
    );
    expect(screen.getAllByRole('button', { name: /تکمیل‌شده/ }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /تکمیل مدارک/ }).length).toBeGreaterThan(0);
  });

  it('renders non-requester tabs for ops.eval and scopes out dossiers not yet at Stage 2', async () => {
    await loginAsUsername('ops.eval');
    renderWithProviders(<CartablePage />, { initialEntries: ['/cartable'] });

    // d-101 is at EVALUATION_PRIORITIZATION -> visible in awaitingMe
    expect((await screen.findAllByText('DOM-PRV-1405-D01-000001')).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /همه درخواست‌ها/ })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /درخواست‌های مرتبط با واحد من/ }),
    ).not.toBeInTheDocument();

    // Switch to all tab: d-102 only has Stage 1 submission and is at Stage 4, so not in ops.eval scope
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /همه درخواست‌ها/ }));
    expect(screen.queryByText('DOM-IND-1405-D02-000002')).not.toBeInTheDocument();
  });

  it('filters dossiers by trackingCode search query', async () => {
    await loginAsUsername('req.karimi');
    renderWithProviders(<CartablePage />, { initialEntries: ['/cartable'] });

    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /درخواست‌های مرتبط با واحد من/ }));
    expect((await screen.findAllByText('DOM-PRV-1405-D01-000001')).length).toBeGreaterThan(0);

    const searchInput = screen.getByRole('searchbox');
    await user.type(searchInput, 'D03-000003');

    await waitFor(() => {
      expect(screen.getAllByText('FOR-IND-1405-D03-000003').length).toBeGreaterThan(0);
      expect(screen.queryByText('DOM-PRV-1405-D01-000001')).not.toBeInTheDocument();
    });
  });

  it('shows unseen rejection alarm for req.karimi and clears it when the rejected dossier is clicked', async () => {
    // Reject d-101 as ops.eval
    await loginAsUsername('ops.eval');
    const d101 = await (await fetch('/api/v1/need-requests/d-101')).json();
    await fetch('/api/v1/need-requests/d-101/stages/evaluation-prioritization', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        finalOpinion: 'عدم تأیید جهت تست اعلان کارتابل.',
        actionResult: 'REJECT',
        lockVersion: d101.lockVersion,
      }),
    });

    // Log in as req.karimi and open cartable
    const reqUser = await loginAsUsername('req.karimi');
    renderWithProviders(<CartablePage />, { initialEntries: ['/cartable'] });

    const user = userEvent.setup();
    const returnedTabs = await screen.findAllByRole('button', { name: /برگشتی \/ عدم تأیید/ });
    await user.click(returnedTabs[0]!);

    const rejectedCodes = await screen.findAllByText('DOM-PRV-1405-D01-000001');
    expect(rejectedCodes.length).toBeGreaterThan(0);
    expect(screen.getAllByText('عدم تأیید').length).toBeGreaterThan(0);

    // Before click, alarm is not acknowledged
    expect(useRejectionAlarmStore.getState().seenKeys[`${reqUser.userId}:d-101`]).toBeUndefined();

    const optionRow = screen.getByRole('option');
    await user.click(optionRow);

    await waitFor(() => {
      expect(useRejectionAlarmStore.getState().seenKeys[`${reqUser.userId}:d-101`]).toBe(true);
    });
  });
});
