import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { server } from '@/test/server';
import { renderWithProviders } from '@/test/renderWithProviders';
import { useUiStore } from '@/shared/stores/uiStore';
import { LoginForm } from '../components/LoginForm';

describe('LoginForm', () => {
  it('submits valid credentials and invokes onSuccess', async () => {
    server.use(
      http.post('/api/v1/auth/login', () => {
        return HttpResponse.json({
          id: 'u-1',
          email: 'user@example.com',
          name: 'Test User',
        });
      }),
    );

    const onSuccess = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<LoginForm onSuccess={onSuccess} />, { locale: 'en' });

    await user.type(screen.getByLabelText('Email'), 'user@example.com');
    await user.type(screen.getByLabelText('Password'), 'strongpass123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });
  });

  it('shows Zod validation error on invalid email without calling API', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginForm />, { locale: 'en' });

    await user.type(screen.getByLabelText('Email'), 'not-an-email');
    await user.type(screen.getByLabelText('Password'), '123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Please enter a valid email address.')).toBeInTheDocument();
    expect(await screen.findByText('Password must be at least 8 characters.')).toBeInTheDocument();
  });

  it('maps RFC 9457 422 field errors onto exact AntD Form items', async () => {
    server.use(
      http.post('/api/v1/auth/login', () => {
        return HttpResponse.json(
          {
            title: 'Validation Failed',
            status: 422,
            errors: [{ field: 'email', message: 'Email is blocked by policy' }],
          },
          { status: 422 },
        );
      }),
    );

    const user = userEvent.setup();
    renderWithProviders(<LoginForm />, { locale: 'en' });

    await user.type(screen.getByLabelText('Email'), 'blocked@example.com');
    await user.type(screen.getByLabelText('Password'), 'strongpass123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Email is blocked by policy')).toBeInTheDocument();
  });

  it('shows root alert on 401 unauthorized response', async () => {
    server.use(
      http.post('/api/v1/auth/login', () => {
        return HttpResponse.json(
          {
            title: 'Unauthorized',
            status: 401,
            detail: 'Invalid email or password.',
          },
          { status: 401 },
        );
      }),
    );

    const user = userEvent.setup();
    renderWithProviders(<LoginForm />, { locale: 'en' });

    await user.type(screen.getByLabelText('Email'), 'user@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrongpass123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Invalid email or password.');
  });

  it('switches live between fa (RTL) and en (LTR) without losing form input', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginForm />, { locale: 'fa' });

    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('fa');

    const emailInput = screen.getByLabelText('ایمیل');
    await user.type(emailInput, 'user@example.com');

    act(() => {
      useUiStore.getState().setLanguage('en');
    });

    await waitFor(() => {
      expect(document.documentElement.dir).toBe('ltr');
      expect(document.documentElement.lang).toBe('en');
    });
    expect(screen.getByLabelText('Email')).toHaveValue('user@example.com');
  });
});
