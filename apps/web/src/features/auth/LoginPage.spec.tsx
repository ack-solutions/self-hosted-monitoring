import { ThemeProvider } from '@mui/material/styles';
import { createQueryClient } from '@shm/data-access';
import { createAppTheme } from '@shm/ui';
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LoginPage } from './LoginPage.js';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const session = {
  user: {
    id: '1',
    email: 'admin@example.com',
    name: 'Admin',
    themePreference: 'system',
    createdAt: '2026-01-01T00:00:00Z',
  },
  expiresAt: '2026-01-02T00:00:00Z',
};

function renderLogin() {
  const router = createMemoryRouter(
    [
      { path: '/login', element: <LoginPage /> },
      { path: '/monitors', element: <p>Monitors page</p> },
    ],
    { initialEntries: [{ pathname: '/login', state: { from: '/monitors' } }] },
  );
  render(
    <ThemeProvider theme={createAppTheme()}>
      <QueryClientProvider client={createQueryClient()}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </ThemeProvider>,
  );
}

describe('LoginPage', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('validates the form before calling the API', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(json(401, { statusCode: 401, message: 'Please sign in to continue.' }));
    vi.stubGlobal('fetch', fetchMock);
    renderLogin();
    await userEvent.click(await screen.findByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter your email address.')).toBeInTheDocument();
    expect(screen.getByText('Enter your password.')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shows the server message when sign-in fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.endsWith('/auth/login')
          ? json(401, {
              statusCode: 401,
              error: 'Unauthorized',
              message: 'The email or password is incorrect.',
            })
          : json(401, { statusCode: 401, message: 'Please sign in to continue.' }),
      ),
    );
    renderLogin();
    await userEvent.type(await screen.findByLabelText('Email'), 'admin@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The email or password is incorrect.',
    );
  });

  it('returns to the requested page after signing in', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.endsWith('/auth/login')
          ? json(200, session)
          : json(401, { statusCode: 401, message: 'Please sign in to continue.' }),
      ),
    );
    renderLogin();
    await userEvent.type(await screen.findByLabelText('Email'), 'admin@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'correct-password');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Monitors page')).toBeInTheDocument();
  });
});
