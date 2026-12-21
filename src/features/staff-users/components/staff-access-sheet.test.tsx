import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderWithQuery, roles, staffUser, superAdmin } from '../test-utils';
import { StaffUserDetail } from './staff-user-detail';

const toastSuccess = vi.hoisted(() => vi.fn());
vi.mock('@kiranamart/ui-web', async (original) => ({
  ...(await original<typeof import('@kiranamart/ui-web')>()),
  toast: { success: toastSuccess, error: vi.fn() }
}));

describe('Roles and access panel (IAM-W3.3)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('only with access.scope.edit, never on your own account', async () => {
    fakeBackend({
      'GET /access/users/u1': { body: { data: staffUser() } },
      'GET /access/users/me': { body: { data: staffUser({ id: 'me' }) } }
    });
    const { unmount } = renderWithQuery(
      <StaffUserDetail
        id='u1'
        viewer={{ id: 'x', isSuperAdmin: false, permissions: ['access.users.view'] }}
      />
    );
    await screen.findByRole('heading', { name: 'Priya Sharma' });
    expect(screen.queryByRole('button', { name: 'Roles and access' })).not.toBeInTheDocument();
    unmount();
    renderWithQuery(<StaffUserDetail id='me' viewer={superAdmin} />);
    await screen.findByText(/This is your account/);
    expect(screen.queryByRole('button', { name: 'Roles and access' })).not.toBeInTheDocument();
  });

  it('limits scope by the picked roles, validates and saves roles + scope', async () => {
    const sent = fakeBackend({
      'GET /access/users/u1': { body: { data: staffUser() } },
      'GET /access/roles': { body: { data: roles } },
      'PUT /access/users/u1/access': ({ body }) => ({
        body: {
          data: staffUser({
            roles: [{ id: 'r-store', code: 'store_manager', name: 'Store manager' }],
            scope: (body as { scope: never }).scope
          })
        }
      })
    });
    renderWithQuery(<StaffUserDetail id='u1' viewer={superAdmin} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Roles and access' }));
    expect(await screen.findByText('Roles and access: Priya Sharma')).toBeInTheDocument();
    expect(screen.getByLabelText('City codes')).toHaveValue('blr');

    // Swap City head for Store manager: City scope is now too wide.
    await userEvent.click(await screen.findByRole('checkbox', { name: 'City head' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Store manager' }));
    expect(
      screen.getAllByText('The picked roles allow at most Stores scope.').length
    ).toBeGreaterThan(0);
    await userEvent.click(screen.getByRole('button', { name: 'Save access' }));
    expect(screen.getByRole('alert')).toHaveTextContent('at most Stores');

    await userEvent.click(screen.getByRole('radio', { name: /Specific stores/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Save access' }));
    expect(await screen.findByText('Pick at least one store.')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Store codes'), 'blr-hsr-01');
    await userEvent.click(screen.getByRole('button', { name: 'Save access' }));

    await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith('Access saved for Priya Sharma'));
    expect(sent.find((r) => r.method === 'PUT')?.body).toEqual({
      role_ids: ['r-store'],
      scope: { level: 'stores', city_ids: ['blr'], store_ids: ['blr-hsr-01'] }
    });
  });
});
