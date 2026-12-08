import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '@/test/server';
import { renderWithProviders } from '@/test/renderWithProviders';
import { DashboardPage } from '../pages/DashboardPage';

describe('DashboardPage', () => {
  it('renders healthy server status from MSW', async () => {
    renderWithProviders(<DashboardPage />, { locale: 'en' });

    expect(await screen.findByText('Healthy')).toBeInTheDocument();
  });

  it('renders error alert and retries on 500 failure', async () => {
    let attempt = 0;
    server.use(
      http.get('/api/v1/health', () => {
        attempt += 1;
        if (attempt === 1) {
          return HttpResponse.json(
            { title: 'Internal Server Error', status: 500 },
            { status: 500 },
          );
        }
        return HttpResponse.json({ status: 'ok' });
      }),
    );

    const user = userEvent.setup();
    renderWithProviders(<DashboardPage />, { locale: 'en' });

    expect(await screen.findByText('Unable to reach the server.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Healthy')).toBeInTheDocument();
  });
});
