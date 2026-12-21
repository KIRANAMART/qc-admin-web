import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { answer, renderWithQuery, sentBody } from '../test-utils';
import { ResetPasswordForm } from './reset-password-form';

const save = () => screen.getByRole('button', { name: 'Save new password' });

async function fill(password: string, confirm: string) {
  await userEvent.type(screen.getByLabelText('New password'), password);
  await userEvent.type(screen.getByLabelText('Confirm password'), confirm);
}

describe('ResetPasswordForm (IAM-W1.2b)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('a link without a token shows the expired screen', () => {
    renderWithQuery(<ResetPasswordForm token='' />);
    expect(screen.getByText('This link has expired')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Request a new link' })).toHaveAttribute(
      'href',
      '/forgot-password'
    );
  });

  it('keeps Save disabled until every rule passes', async () => {
    renderWithQuery(<ResetPasswordForm token='abc' />);
    expect(save()).toBeDisabled();
    await userEvent.type(screen.getByLabelText('New password'), 'kirana12');
    expect(screen.getByText('At least 10 characters').parentElement).toHaveTextContent('(missing)');
    expect(save()).toBeDisabled();
    await userEvent.type(screen.getByLabelText('New password'), 'Secret');
    expect(save()).toBeEnabled();
  });

  it('shows "Passwords do not match" when leaving the confirm field', async () => {
    renderWithQuery(<ResetPasswordForm token='abc' />);
    await fill('Kirana-Secret-1', 'Kirana-Secret-2');
    await userEvent.tab();
    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();
  });

  it('saves and shows Password changed', async () => {
    const fetch = answer(200, { ok: true });
    renderWithQuery(<ResetPasswordForm token='abc' />);
    await fill('Kirana-Secret-1', 'Kirana-Secret-1');
    await userEvent.click(save());
    expect(await screen.findByText('Password changed')).toBeInTheDocument();
    expect(sentBody(fetch)).toEqual({
      token: 'abc',
      password: 'Kirana-Secret-1',
      passwordConfirmation: 'Kirana-Secret-1'
    });
    expect(screen.getByRole('link', { name: 'Go to sign in' })).toHaveAttribute('href', '/login');
  });

  it('an expired or used token (410) shows the expired screen', async () => {
    answer(410, { code: 'RESET_TOKEN_INVALID', message: 'x' });
    renderWithQuery(<ResetPasswordForm token='old' />);
    await fill('Kirana-Secret-1', 'Kirana-Secret-1');
    await userEvent.click(save());
    expect(await screen.findByText('This link has expired')).toBeInTheDocument();
  });

  it('a recently used password shows the backend message', async () => {
    answer(422, {
      code: 'VALIDATION_FAILED',
      message: 'x',
      fields: { password: "Choose a password you haven't used recently." }
    });
    renderWithQuery(<ResetPasswordForm token='abc' />);
    await fill('Kirana-Secret-1', 'Kirana-Secret-1');
    await userEvent.click(save());
    expect(
      await screen.findByText("Choose a password you haven't used recently.")
    ).toBeInTheDocument();
  });
});

describe('ResetPasswordForm kind="invite" (/set-password, KAN-171)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('welcomes the new user and saves the first password', async () => {
    const fetch = answer(200, { ok: true });
    renderWithQuery(<ResetPasswordForm token='inv' kind='invite' />);
    expect(screen.getByText('Set your password')).toBeInTheDocument();
    expect(screen.queryByText('Not one of your last 3 passwords')).not.toBeInTheDocument();
    await fill('Kirana-Secret-1', 'Kirana-Secret-1');
    await userEvent.click(screen.getByRole('button', { name: 'Set password' }));
    expect(await screen.findByText('Password set')).toBeInTheDocument();
    expect(screen.getByText(/Your account is active/)).toBeInTheDocument();
    expect(sentBody(fetch)).toMatchObject({ token: 'inv' });
    expect(screen.getByRole('link', { name: 'Go to sign in' })).toHaveAttribute('href', '/login');
  });

  it('an expired invite asks for a new invite, not "forgot password"', async () => {
    answer(410, { code: 'RESET_TOKEN_INVALID', message: 'x' });
    renderWithQuery(<ResetPasswordForm token='old' kind='invite' />);
    await fill('Kirana-Secret-1', 'Kirana-Secret-1');
    await userEvent.click(screen.getByRole('button', { name: 'Set password' }));
    expect(await screen.findByText('This invite has expired')).toBeInTheDocument();
    expect(screen.getByText(/Ask your administrator to send a new invite/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Request a new link' })).not.toBeInTheDocument();
  });
});
