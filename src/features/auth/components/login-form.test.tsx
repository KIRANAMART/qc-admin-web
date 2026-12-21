import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { answer, renderWithQuery, sentBody } from '../test-utils';
import { LoginForm } from './login-form';

const router = { replace: vi.fn(), refresh: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

async function signIn(identifier = 'anish@kiranamart.in', password = 'Secret-pass-1') {
  renderWithQuery(<LoginForm next='/dashboard/orders' />);
  await userEvent.type(screen.getByLabelText('Email or mobile number'), identifier);
  await userEvent.type(screen.getByLabelText('Password'), password);
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('LoginForm (IAM-W1.1)', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it('shows validation errors and does not call the API for empty input', async () => {
    const fetch = answer(200);
    renderWithQuery(<LoginForm next='/dashboard/overview' />);
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Enter your email or mobile number')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects a bad identifier format', async () => {
    const fetch = answer(200);
    await signIn('anish@', 'x');
    expect(
      await screen.findByText('Enter a valid email or 10-digit mobile number')
    ).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('signs in with Remember me and goes to ?next', async () => {
    const fetch = answer(200, { user: {} });
    renderWithQuery(<LoginForm next='/dashboard/orders' />);
    await userEvent.type(screen.getByLabelText('Email or mobile number'), '9876543210');
    await userEvent.type(screen.getByLabelText('Password'), 'Secret-pass-1');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Remember me for 30 days' }));
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith('/dashboard/orders'));
    expect(fetch.mock.calls[0]?.[0]).toBe('/api/auth/login');
    expect(sentBody(fetch)).toEqual({
      identifier: '9876543210',
      password: 'Secret-pass-1',
      remember: true
    });
  });

  it('wrong password: one message for all, password cleared', async () => {
    answer(401, { code: 'INVALID_CREDENTIALS', message: 'x' });
    await signIn();
    expect(await screen.findByText('Email or password is incorrect.')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toHaveValue('');
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('locked (423): explains the lock and disables Sign in', async () => {
    answer(
      423,
      { code: 'ACCOUNT_LOCKED', message: 'x', retry_after: 900 },
      { 'Retry-After': '900' }
    );
    await signIn();
    expect(
      await screen.findByText(/locked for 15 minutes after 5 failed tries/)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Forgot password?' })).toHaveAttribute(
      'href',
      '/forgot-password'
    );
  });

  it('rate limited (429): Retry-After drives a countdown on the button', async () => {
    answer(429, { code: 'RATE_LIMITED', message: 'x', retry_after: 58 });
    await signIn();
    expect(await screen.findByRole('button', { name: 'Try again in 0:58' })).toBeDisabled();
    expect(screen.getByText(/Too many sign-in attempts from this device/)).toBeInTheDocument();
  });

  it('server or network error keeps the values and shows the request id', async () => {
    answer(502, { code: 'SERVER_ERROR', message: 'x', request_id: '7f3c-91ab' });
    await signIn();
    expect(
      await screen.findByText(/Can't reach the server.*Request id 7f3c-91ab/)
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toHaveValue('Secret-pass-1');
  });

  it('Show/Hide reveals the password', async () => {
    renderWithQuery(<LoginForm next='/dashboard/overview' />);
    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(input).toHaveAttribute('type', 'text');
  });
});
