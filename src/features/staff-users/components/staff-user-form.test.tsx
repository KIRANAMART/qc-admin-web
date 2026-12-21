import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderWithQuery, roles, staffUser, superAdmin } from '../test-utils';
import { StaffUserForm } from './staff-user-form';

const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));
const toastSuccess = vi.hoisted(() => vi.fn());
vi.mock('@kiranamart/ui-web', async (original) => ({
  ...(await original<typeof import('@kiranamart/ui-web')>()),
  toast: { success: toastSuccess, error: vi.fn() }
}));

async function fill() {
  await userEvent.type(screen.getByLabelText(/Full name/), 'Priya Sharma');
  await userEvent.type(screen.getByLabelText(/Work email/), 'priya@kiranamart.in');
  await userEvent.type(screen.getByLabelText(/Mobile/), '9876543210');
  await userEvent.click(await screen.findByRole('checkbox', { name: 'City head' }));
}

describe('StaffUserForm (IAM-W2.2)', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it('shows the wireframe messages and sends nothing when empty', async () => {
    const sent = fakeBackend({ 'GET /access/roles': { body: { data: roles } } });
    renderWithQuery(<StaffUserForm viewer={superAdmin} />);
    await screen.findByRole('checkbox', { name: 'City head' });
    await userEvent.click(screen.getByRole('button', { name: 'Create and send invite' }));
    expect(await screen.findByText('Enter the full name')).toBeInTheDocument();
    expect(screen.getByText('Enter a work email')).toBeInTheDocument();
    expect(screen.getByText('Enter a 10-digit mobile number starting 6-9')).toBeInTheDocument();
    expect(screen.getByText('Pick at least one role')).toBeInTheDocument();
    expect(sent.filter((r) => r.method === 'POST')).toHaveLength(0);
  });

  it('creates the user, toasts and opens the detail page', async () => {
    const sent = fakeBackend({
      'GET /access/roles': { body: { data: roles } },
      'POST /access/users': {
        status: 201,
        body: { data: staffUser({ id: 'new1', status: 'invited' }) }
      }
    });
    renderWithQuery(<StaffUserForm viewer={superAdmin} />);
    await fill();
    await userEvent.click(screen.getByRole('button', { name: 'Create and send invite' }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/dashboard/access/users/new1'));
    expect(sent.find((r) => r.method === 'POST')?.body).toMatchObject({ role_ids: ['r-city'] });
    expect(toastSuccess).toHaveBeenCalledWith(
      'Staff user created. Invite sent to priya@kiranamart.in'
    );
  });

  it('shows a 422 duplicate email next to the field and keeps the form', async () => {
    fakeBackend({
      'GET /access/roles': { body: { data: roles } },
      'POST /access/users': {
        status: 422,
        body: {
          code: 'VALIDATION_FAILED',
          errors: [{ field: 'email', message: 'The email has already been taken.' }]
        }
      }
    });
    renderWithQuery(<StaffUserForm viewer={superAdmin} />);
    await fill();
    await userEvent.click(screen.getByRole('button', { name: 'Create and send invite' }));
    expect(
      await screen.findByText('A staff user with this email already exists.')
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Full name/)).toHaveValue('Priya Sharma');
    expect(router.push).not.toHaveBeenCalled();
  });

  it('edit: Save changes is off until something changes; own roles are read-only', async () => {
    fakeBackend({ 'GET /access/roles': { body: { data: roles } } });
    renderWithQuery(<StaffUserForm viewer={superAdmin} user={staffUser({ id: 'me' })} />);
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    expect(await screen.findByRole('checkbox', { name: 'City head' })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
    expect(screen.getByText("You can't change your own roles.")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/Full name/), ' Rao');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled();
  });

  it('edit: only a super admin can change the email', () => {
    fakeBackend({ 'GET /access/roles': { body: { data: roles } } });
    renderWithQuery(
      <StaffUserForm
        viewer={{ id: 'x', isSuperAdmin: false, permissions: ['access.users.edit'] }}
        user={staffUser()}
      />
    );
    expect(screen.getByLabelText(/Work email/)).toBeDisabled();
  });
});
