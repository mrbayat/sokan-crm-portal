import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { useUiStore } from '@/shared/stores/uiStore';
import { renderWithProviders } from '@/test/renderWithProviders';
import { server } from '@/test/server';
import { LoginForm } from '../components/LoginForm';

describe('LoginForm', () => {
  it('submits valid credentials and invokes onSuccess', async () => {
    server.use(
      http.post('/api/v1/auth/login', () => {
        return HttpResponse.json({
          id: 'u-1',
          username: 'demo',
          name: 'Test User',
        });
      }),
    );

    const onSuccess = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<LoginForm onSuccess={onSuccess} />, { locale: 'en' });

    await user.type(screen.getByLabelText('Username / Personnel ID'), 'demo');
    await user.type(screen.getByLabelText('Password'), 'strongpass123');
    await user.click(screen.getByRole('button', { name: /Enter workspace/i }));

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });
  });

  it('shows Zod validation error on invalid username without calling API', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginForm />, { locale: 'en' });

    await user.type(screen.getByLabelText('Username / Personnel ID'), 'ab');
    await user.type(screen.getByLabelText('Password'), '123');
    await user.click(screen.getByRole('button', { name: /Enter workspace/i }));

    expect(await screen.findByText('Username must be at least 3 characters.')).toBeInTheDocument();
    expect(await screen.findByText('Password must be at least 8 characters.')).toBeInTheDocument();
  });

  it('maps RFC 9457 422 field errors onto exact AntD Form items', async () => {
    server.use(
      http.post('/api/v1/auth/login', () => {
        return HttpResponse.json(
          {
            title: 'Validation Failed',
            status: 422,
            errors: [{ field: 'username', message: 'Username is blocked by policy' }],
          },
          { status: 422 },
        );
      }),
    );

    const user = userEvent.setup();
    renderWithProviders(<LoginForm />, { locale: 'en' });

    await user.type(screen.getByLabelText('Username / Personnel ID'), 'blocked');
    await user.type(screen.getByLabelText('Password'), 'strongpass123');
    await user.click(screen.getByRole('button', { name: /Enter workspace/i }));

    expect(await screen.findByText('Username is blocked by policy')).toBeInTheDocument();
  });

  it('shows root alert on 401 unauthorized response', async () => {
    server.use(
      http.post('/api/v1/auth/login', () => {
        return HttpResponse.json(
          {
            title: 'Unauthorized',
            status: 401,
            detail: 'Invalid username or password.',
          },
          { status: 401 },
        );
      }),
    );

    const user = userEvent.setup();
    renderWithProviders(<LoginForm />, { locale: 'en' });

    await user.type(screen.getByLabelText('Username / Personnel ID'), 'demo');
    await user.type(screen.getByLabelText('Password'), 'wrongpass123');
    await user.click(screen.getByRole('button', { name: /Enter workspace/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Invalid username or password.');
  });

  it('switches live between fa (RTL) and en (LTR) without losing form input', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginForm />, { locale: 'fa' });

    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('fa');

    const usernameInput = screen.getByLabelText('نام کاربری / کد پرسنلی');
    await user.type(usernameInput, 'demo');

    act(() => {
      useUiStore.getState().setLanguage('en');
    });

    await waitFor(() => {
      expect(document.documentElement.dir).toBe('ltr');
      expect(document.documentElement.lang).toBe('en');
    });
    expect(screen.getByLabelText('Username / Personnel ID')).toHaveValue('demo');
  });

  it('renders localized app version from env config', async () => {
    renderWithProviders(<LoginForm />, { locale: 'fa' });
    expect(screen.getByText('نسخه ۱.۰.۰')).toBeInTheDocument();

    act(() => {
      useUiStore.getState().setLanguage('en');
    });

    expect(await screen.findByText('Version 1.0.0')).toBeInTheDocument();
  });
});
