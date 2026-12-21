import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { answer, renderWithQuery, sentBody } from '../test-utils';
import { ForgotPasswordForm } from './forgot-password-form';

async function request(email: string) {
  renderWithQuery(<ForgotPasswordForm />);
  await userEvent.type(screen.getByLabelText('Work email'), email);
  await userEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
}

describe('ForgotPasswordForm (IAM-W1.2a)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('validates the email before sending', async () => {
    const fetch = answer(202);
    await request('anish@kiranamart');
    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('shows "Check your email" and locks Resend for 60 seconds', async () => {
    const fetch = answer(202, { ok: true });
    await request(' Anish@KiranaMart.in ');
    expect(await screen.findByText('Check your email')).toBeInTheDocument();
    expect(screen.getByText(/If an account exists for anish@kiranamart.in/)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Resend link in 1:00|Resend link in 0:59/ })
    ).toBeDisabled();
    expect(sentBody(fetch)).toEqual({ email: 'anish@kiranamart.in' });
  });

  it('429: too many reset requests, with minutes left', async () => {
    answer(429, { code: 'RATE_LIMITED', message: 'x', retry_after: 3100 });
    await request('anish@kiranamart.in');
    expect(
      await screen.findByText('Too many reset requests. Try again in 52 minutes.')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send reset link' })).toBeDisabled();
  });

  it('server error shows the request id and keeps the email', async () => {
    answer(502, { code: 'SERVER_ERROR', message: 'x', request_id: '2b81-0c4e' });
    await request('anish@kiranamart.in');
    expect(await screen.findByText(/Request id 2b81-0c4e/)).toBeInTheDocument();
    expect(screen.getByLabelText('Work email')).toHaveValue('anish@kiranamart.in');
  });
});
