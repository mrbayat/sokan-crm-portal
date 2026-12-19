import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { server } from '@/test/server';
import { AdminRegistrationForm } from '../components/AdminRegistrationForm';
import { UserRegistrationForm } from '../components/UserRegistrationForm';
import {
  getDomainsForPositions,
  getPositionsForUnit,
  REQUEST_REGISTRATION_POSITION_ID,
  resolvePositionSelection,
  validateRegistrationSelection,
} from '../data/userRegistrationLookups';

describe('User registration domain rules (Section 4 of project-document.md)', () => {
  it('adds ثبت درخواست only for units with canRegisterRequest = true', () => {
    const techCmdPositions = getPositionsForUnit('unit-tech-cmd', 'ثبت درخواست');
    expect(techCmdPositions.some((p) => p.id === REQUEST_REGISTRATION_POSITION_ID)).toBe(true);

    const opsOfficePositions = getPositionsForUnit('unit-ops-office', 'ثبت درخواست');
    expect(opsOfficePositions.some((p) => p.id === REQUEST_REGISTRATION_POSITION_ID)).toBe(false);

    const planPositions = getPositionsForUnit('unit-plan', 'ثبت درخواست');
    expect(planPositions.some((p) => p.id === REQUEST_REGISTRATION_POSITION_ID)).toBe(false);

    // Unannounced unit returns empty positions
    expect(getPositionsForUnit('unit-intel', 'ثبت درخواست')).toEqual([]);
  });

  it('enforces mutual exclusion between ثبت درخواست and other positions', () => {
    expect(
      resolvePositionSelection(
        [REQUEST_REGISTRATION_POSITION_ID],
        [REQUEST_REGISTRATION_POSITION_ID, 'pos-tech-liaison'],
      ),
    ).toEqual(['pos-tech-liaison']);

    expect(
      resolvePositionSelection(
        ['pos-tech-liaison'],
        ['pos-tech-liaison', REQUEST_REGISTRATION_POSITION_ID],
      ),
    ).toEqual([REQUEST_REGISTRATION_POSITION_ID]);

    expect(
      validateRegistrationSelection({
        organizationUnit: 'unit-tech-cmd',
        positions: [REQUEST_REGISTRATION_POSITION_ID, 'pos-tech-liaison'],
        requestDomainIds: [],
        requestRegistrationLabel: 'ثبت درخواست',
      }),
    ).toBe('positionExclusive');
  });

  it('loads domains only from selected positions with domainIds and requires at least one domain', () => {
    const evalDomains = getDomainsForPositions(['pos-ops-eval']);
    expect(evalDomains.map((d) => d.id)).toEqual([
      'domain-missile',
      'domain-air-defense',
      'domain-uav',
      'domain-air',
      'domain-navy',
    ]);

    expect(
      validateRegistrationSelection({
        organizationUnit: 'unit-ops-office',
        positions: ['pos-ops-eval'],
        requestDomainIds: [],
        requestRegistrationLabel: 'ثبت درخواست',
      }),
    ).toBe('domainRequired');

    expect(
      validateRegistrationSelection({
        organizationUnit: 'unit-ops-office',
        positions: ['pos-ops-eval'],
        requestDomainIds: ['domain-missile'],
        requestRegistrationLabel: 'ثبت درخواست',
      }),
    ).toBeNull();

    // Selecting a domain belonging to another position fails
    expect(
      validateRegistrationSelection({
        organizationUnit: 'unit-ops-office',
        positions: ['pos-ops-eval'],
        requestDomainIds: ['domain-ew'],
        requestRegistrationLabel: 'ثبت درخواست',
      }),
    ).toBe('domainInvalid');
  });
});

describe('UserRegistrationForm UI', () => {
  it('shows position mutual-exclusion note when فرماندهی فنی is selected and hides domain field for ثبت درخواست', async () => {
    renderWithProviders(<UserRegistrationForm />);
    const user = userEvent.setup();

    // Select organizationUnit = فرماندهی فنی
    const unitSelect = screen.getByLabelText('یگان');
    await user.click(unitSelect);
    await user.click(await screen.findByText('فرماندهی فنی'));

    // Mutual-exclusion helper note appears
    expect(
      await screen.findByText(
        'یا فقط «ثبت درخواست» را انتخاب کنید، یا سمت‌های دیگر را. این دو را با هم نمی‌توانید انتخاب کنید.',
      ),
    ).toBeInTheDocument();

    // Domain field is not shown for فرماندهی فنی
    expect(screen.queryByLabelText('حوزه')).not.toBeInTheDocument();
  });

  it('dynamically reveals the حوزه multi-select when اداره عملیات -> مدیر ارزیاب is selected', async () => {
    renderWithProviders(<UserRegistrationForm />);
    const user = userEvent.setup();

    const unitSelect = screen.getByLabelText('یگان');
    await user.click(unitSelect);
    await user.click(await screen.findByText('اداره عملیات'));

    const comboboxes = screen.getAllByRole('combobox');
    await user.click(comboboxes[1]!);
    await user.click(await screen.findByText('مدیر ارزیاب'));

    expect(await screen.findByText('حوزه')).toBeInTheDocument();
  });
});

describe('AdminRegistrationForm', () => {
  it('submits valid admin payload to POST /api/v1/users/admins', async () => {
    let capturedBody: Record<string, unknown> | null = null;
    server.use(
      http.post('/api/v1/users/admins', async ({ request }) => {
        capturedBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          {
            id: 'usr-admin-1',
            username: capturedBody.username,
            firstName: capturedBody.firstName,
            lastName: capturedBody.lastName,
            status: 'active',
            role: 'admin',
          },
          { status: 201 },
        );
      }),
    );

    renderWithProviders(<AdminRegistrationForm />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('نام کاربری'), 'admin.ali');
    await user.type(screen.getByLabelText('رمز عبور'), 'AdminPass123');
    await user.type(screen.getByLabelText('نام'), 'علی');
    await user.type(screen.getByLabelText('نام خانوادگی'), 'رضایی');
    await user.click(screen.getByRole('button', { name: 'ثبت مدیر سیستم' }));

    await waitFor(() => {
      expect(capturedBody).toEqual({
        username: 'admin.ali',
        password: 'AdminPass123',
        firstName: 'علی',
        lastName: 'رضایی',
      });
    });
  });

  it('validates password policy without calling API', async () => {
    renderWithProviders(<AdminRegistrationForm />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('نام کاربری'), 'admin.ali');
    await user.type(screen.getByLabelText('رمز عبور'), 'onlyletters');
    await user.type(screen.getByLabelText('نام'), 'علی');
    await user.type(screen.getByLabelText('نام خانوادگی'), 'رضایی');
    await user.click(screen.getByRole('button', { name: 'ثبت مدیر سیستم' }));

    expect(
      await screen.findByText('رمز عبور باید حداقل شامل یک حرف انگلیسی و یک عدد باشد.'),
    ).toBeInTheDocument();
  });
});
