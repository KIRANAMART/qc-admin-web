import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { catalog, role } from '../test-utils';
import { RoleCreate } from './role-create';
import { RoleEditor } from './role-editor';

const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));
const toastSuccess = vi.hoisted(() => vi.fn());
vi.mock('@kiranamart/ui-web', async (original) => ({
  ...(await original<typeof import('@kiranamart/ui-web')>()),
  toast: { success: toastSuccess, error: vi.fn() }
}));

const superAdmin = { id: 'me', isSuperAdmin: true, permissions: ['*'] };
const catalogRoute = { 'GET /access/permissions': { body: { data: catalog } } };

describe('Role form + permission matrix (IAM-W3.2)', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it('validates, then creates a role; ticking Approve also ticks View', async () => {
    const sent = fakeBackend({
      ...catalogRoute,
      'POST /access/roles': {
        status: 201,
        body: { data: role({ id: 'r9', name: 'Refunds lead' }) }
      }
    });
    renderWithQuery(<RoleCreate viewer={superAdmin} fromId={null} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Create role' }));
    expect(await screen.findByText('Enter a role name')).toBeInTheDocument();
    expect(screen.getByText('Tick at least one permission')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText(/Role name/), 'Refunds lead');
    await userEvent.click(screen.getByRole('button', { name: /Orders/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Orders / Refund Approve' }));
    expect(screen.getByRole('checkbox', { name: 'Orders / Refund View' })).toBeChecked();
    expect(screen.getByTestId('matrix-count')).toHaveTextContent('0 of 7 module permissions on');
    await userEvent.click(screen.getByRole('button', { name: 'Create role' }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/dashboard/access/roles/r9'));
    expect(sent.find((r) => r.method === 'POST')?.body).toEqual({
      name: 'Refunds lead',
      description: null,
      scope_level: 'city',
      permissions: ['orders.refund.approve', 'orders.refund.view']
    });
    expect(toastSuccess).toHaveBeenCalledWith('Role "Refunds lead" created');
  });

  it('shows a taken name next to the field', async () => {
    fakeBackend({
      ...catalogRoute,
      'POST /access/roles': {
        status: 422,
        body: {
          status: 422,
          code: 'VALIDATION_FAILED',
          errors: [{ field: 'name', message: 'The name has already been taken.' }]
        }
      }
    });
    renderWithQuery(<RoleCreate viewer={superAdmin} fromId={null} />);
    await userEvent.type(await screen.findByLabelText(/Role name/), 'City head');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Reports all actions' }));
    await userEvent.click(screen.getByRole('button', { name: 'Create role' }));
    expect(await screen.findByText('A role with this name already exists.')).toBeInTheDocument();
  });

  it('duplicate copies permissions and names it "(copy)"', async () => {
    fakeBackend({
      ...catalogRoute,
      'GET /access/roles/s1': {
        body: {
          data: role({
            id: 's1',
            name: 'Store manager',
            is_system: true,
            permissions: ['reports.sales.create']
          })
        }
      }
    });
    renderWithQuery(<RoleCreate viewer={superAdmin} fromId='s1' />);
    expect(await screen.findByLabelText(/Role name/)).toHaveValue('Store manager (copy)');
    expect(screen.getByRole('checkbox', { name: 'Reports View' })).toBeChecked();
  });

  it('system roles are read only with Duplicate to customise', async () => {
    fakeBackend({
      ...catalogRoute,
      'GET /access/roles/s1': {
        body: { data: role({ id: 's1', name: 'Store manager', is_system: true }) }
      }
    });
    renderWithQuery(<RoleEditor id='s1' viewer={superAdmin} />);
    expect(await screen.findByText(/System roles come with the platform/)).toBeInTheDocument();
    expect(screen.getByText('System')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Duplicate to customise' })).toHaveAttribute(
      'href',
      '/dashboard/access/roles/new?from=s1'
    );
    expect(screen.getByRole('checkbox', { name: /^Orders View/ })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
  });

  it('edits a custom role, warns about its users and keeps edits on a save error', async () => {
    const sent = fakeBackend({
      ...catalogRoute,
      'GET /access/roles/r1': { body: { data: role({ users_count: 2 }) } },
      'PATCH /access/roles/r1': { status: 500, body: { status: 500, code: 'SERVER_ERROR' } }
    });
    renderWithQuery(<RoleEditor id='r1' viewer={superAdmin} />);
    expect(await screen.findByText(/Used by 2 staff users/)).toBeInTheDocument();
    const save = screen.getByRole('button', { name: 'Save changes' });
    expect(save).toBeDisabled();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Reports View' }));
    await userEvent.click(save);
    expect(await screen.findByText(/Couldn't save. Your changes are kept/)).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Reports View' })).toBeChecked();
    expect(sent.find((r) => r.method === 'PATCH')?.body).toMatchObject({
      permissions: ['orders.list.view', 'reports.sales.view']
    });
  });

  it("greys out permissions the viewer doesn't hold", async () => {
    fakeBackend({ ...catalogRoute });
    renderWithQuery(
      <RoleCreate
        viewer={{
          id: 'x',
          isSuperAdmin: false,
          permissions: ['access.roles.create', 'reports.sales.view']
        }}
        fromId={null}
      />
    );
    expect(await screen.findByRole('checkbox', { name: 'Reports View' })).not.toHaveAttribute(
      'aria-disabled',
      'true'
    );
    expect(screen.getByRole('checkbox', { name: 'Reports Create' })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
    expect(screen.getByRole('checkbox', { name: /^Orders View/ })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
  });
});
