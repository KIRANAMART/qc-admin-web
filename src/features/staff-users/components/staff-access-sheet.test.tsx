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

const city = (id: string, name: string, code: string) => ({
  id,
  name,
  code,
  state: 'Karnataka'
});
const cityList = {
  body: { data: [city('c-blr', 'Bengaluru', 'BLR'), city('c-myq', 'Mysuru', 'MYQ')], meta: {} }
};
const inBengaluru = staffUser({ scope: { level: 'city', city_ids: ['c-blr'], store_ids: [] } });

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
      'GET /access/users/u1': { body: { data: inBengaluru } },
      'GET /access/roles': { body: { data: roles } },
      'GET /stores/cities': cityList,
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
    expect(await screen.findByRole('checkbox', { name: 'Bengaluru' })).toBeChecked();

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
    await userEvent.type(screen.getByLabelText('Store IDs'), 's-hsr');
    await userEvent.click(screen.getByRole('button', { name: 'Save access' }));

    await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith('Access saved for Priya Sharma'));
    expect(sent.find((r) => r.method === 'PUT')?.body).toEqual({
      role_ids: ['r-store'],
      scope: { level: 'stores', city_ids: ['c-blr'], store_ids: ['s-hsr'] }
    });
  });

  it('picks cities from the real list, keeps an unknown saved one and sends ids', async () => {
    const user = staffUser({ scope: { level: 'city', city_ids: ['old-id'], store_ids: [] } });
    const sent = fakeBackend({
      'GET /access/users/u1': { body: { data: user } },
      'GET /access/roles': { body: { data: roles } },
      'GET /stores/cities': cityList,
      'PUT /access/users/u1/access': { body: { data: user } }
    });
    renderWithQuery(<StaffUserDetail id='u1' viewer={superAdmin} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Roles and access' }));
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Mysuru' }));
    expect(screen.getByRole('checkbox', { name: 'old-id' })).toBeChecked();
    await userEvent.click(screen.getByRole('button', { name: 'Save access' }));

    await waitFor(() => expect(sent.some((r) => r.method === 'PUT')).toBe(true));
    expect(sent.find((r) => r.method === 'PUT')?.body).toEqual({
      role_ids: ['r-city'],
      scope: { level: 'city', city_ids: ['old-id', 'c-myq'], store_ids: [] }
    });
  });

  it('shows the 400 field error of the backend next to the cities', async () => {
    fakeBackend({
      'GET /access/users/u1': { body: { data: inBengaluru } },
      'GET /access/roles': { body: { data: roles } },
      'GET /stores/cities': cityList,
      'PUT /access/users/u1/access': {
        status: 400,
        body: {
          status: 400,
          code: 'VALIDATION_FAILED',
          errors: [{ field: 'scope.city_ids', message: 'Pick at least one city.' }]
        }
      }
    });
    renderWithQuery(<StaffUserDetail id='u1' viewer={superAdmin} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Roles and access' }));
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Mysuru' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save access' }));
    expect(await screen.findByText('Pick at least one city.')).toBeInTheDocument();
  });

  it('does not ask for cities without the permission to see them', async () => {
    const sent = fakeBackend({
      'GET /access/users/u1': { body: { data: inBengaluru } },
      'GET /access/roles': { body: { data: roles } }
    });
    renderWithQuery(
      <StaffUserDetail
        id='u1'
        viewer={{ ...superAdmin, permissions: ['access.users.view', 'access.scope.edit'] }}
      />
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Roles and access' }));
    expect(await screen.findByText(/You need access to Cities/)).toBeInTheDocument();
    expect(sent.some((r) => r.path === '/stores/cities')).toBe(false);
  });
});
