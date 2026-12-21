import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderWithQuery, staffUser, superAdmin } from '../test-utils';
import { StaffUserDetail } from './staff-user-detail';

vi.mock('@kiranamart/ui-web', async (original) => ({
  ...(await original<typeof import('@kiranamart/ui-web')>()),
  toast: { success: vi.fn(), error: vi.fn() }
}));

describe('StaffUserDetail (IAM-W2.3)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('shows the profile, masks the mobile for non super admins, hides actions without permission', async () => {
    fakeBackend({ 'GET /access/users/u1': { body: { data: staffUser() } } });
    renderWithQuery(
      <StaffUserDetail
        id='u1'
        viewer={{ id: 'x', isSuperAdmin: false, permissions: ['access.users'] }}
      />
    );
    expect(await screen.findByRole('heading', { name: 'Priya Sharma' })).toBeInTheDocument();
    expect(screen.getByText('98XXXXX210')).toBeInTheDocument();
    expect(screen.getByText('1 city')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Deactivate' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
  });

  it('same "not found" text for a missing or out-of-scope user', async () => {
    fakeBackend({});
    renderWithQuery(<StaffUserDetail id='zz' viewer={superAdmin} />);
    expect(await screen.findByText('Staff user not found')).toBeInTheDocument();
    expect(screen.getByText(/outside your city/)).toBeInTheDocument();
  });

  it("can't deactivate yourself", async () => {
    fakeBackend({ 'GET /access/users/me': { body: { data: staffUser({ id: 'me' }) } } });
    renderWithQuery(<StaffUserDetail id='me' viewer={superAdmin} />);
    expect(await screen.findByText(/This is your account/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Deactivate' })).not.toBeInTheDocument();
  });

  it('deactivates with a reason, then shows the Inactive state', async () => {
    let current = staffUser();
    const sent = fakeBackend({
      'GET /access/users/u1': () => ({ body: { data: current } }),
      'POST /access/users/u1/deactivate': () => {
        current = staffUser({
          status: 'inactive',
          deactivated_at: '2026-12-21T05:00:00Z',
          deactivation_reason: 'Left the company'
        });
        return { body: { data: current } };
      }
    });
    renderWithQuery(<StaffUserDetail id='u1' viewer={superAdmin} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Deactivate' }));
    const dialog = await screen.findByRole('dialog', { name: 'Deactivate Priya Sharma?' });
    await userEvent.click(screen.getAllByRole('button', { name: 'Deactivate' }).at(-1)!);
    expect(await screen.findByText('Enter a reason (at least 5 characters)')).toBeInTheDocument();
    expect(sent.some((r) => r.method === 'POST')).toBe(false);

    await userEvent.type(screen.getByLabelText(/Reason/), 'Left the company');
    await userEvent.click(screen.getAllByRole('button', { name: 'Deactivate' }).at(-1)!);
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(sent.find((r) => r.method === 'POST')?.body).toEqual({ reason: 'Left the company' });
    expect(await screen.findByText(/Reason: Left the company/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reactivate' })).toBeInTheDocument();
  });

  it('shows the backend reason when deactivation is refused (last super admin)', async () => {
    fakeBackend({
      'GET /access/users/u1': { body: { data: staffUser() } },
      'POST /access/users/u1/deactivate': {
        status: 409,
        body: { code: 'LAST_SUPER_ADMIN', detail: 'At least one active super admin is needed.' }
      }
    });
    renderWithQuery(<StaffUserDetail id='u1' viewer={superAdmin} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Deactivate' }));
    await userEvent.type(await screen.findByLabelText(/Reason/), 'Test reason');
    await userEvent.click(screen.getAllByRole('button', { name: 'Deactivate' }).at(-1)!);
    expect(
      await screen.findByText(/At least one active super admin is needed/)
    ).toBeInTheDocument();
  });
});
