import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { role } from '../test-utils';
import { RolesTable } from './roles-table';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@kiranamart/ui-web', async (original) => ({
  ...(await original<typeof import('@kiranamart/ui-web')>()),
  toast: { success: vi.fn(), error: vi.fn() }
}));

const data = [
  role({ id: 'c1', name: 'Pricing analyst', users_count: 0 }),
  role({
    id: 's1',
    name: 'Store manager',
    is_system: true,
    scope_level: 'stores',
    users_count: 18
  }),
  role({ id: 'c2', name: 'Inventory auditor', users_count: 2 })
];

const render = (permissions: string[], search = '') =>
  renderWithQuery(
    <NuqsTestingAdapter searchParams={search}>
      <RolesTable viewer={{ id: 'me', isSuperAdmin: false, permissions }} />
    </NuqsTestingAdapter>
  );

describe('RolesTable (IAM-W3.1)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('lists system roles first with type, scope and users link', async () => {
    fakeBackend({ 'GET /access/roles': { body: { data } } });
    render(['*']);
    const table = await screen.findByRole('table', { name: 'Roles' });
    const names = within(table)
      .getAllByRole('row')
      .slice(1)
      .map((row) => within(row).getAllByRole('link')[0]?.textContent);
    expect(names).toEqual(['Store manager', 'Inventory auditor', 'Pricing analyst']);
    expect(within(table).getByText('System')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '18 staff users with Store manager' })).toHaveAttribute(
      'href',
      '/dashboard/access/users?role=s1'
    );
    expect(screen.getByText('3 roles (1 system, 2 custom)')).toBeInTheDocument();
  });

  it('no results state with Clear search', async () => {
    fakeBackend({ 'GET /access/roles': { body: { data } } });
    render(['*'], '?q=warehouse');
    expect(await screen.findByText('No roles match "warehouse"')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear search' })).toBeInTheDocument();
  });

  it('system roles have no Delete; a role in use is blocked; an unused one is deleted', async () => {
    const sent = fakeBackend({
      'GET /access/roles': { body: { data } },
      'DELETE /access/roles/c1': { status: 204 }
    });
    render(['access.roles.view', 'access.roles.create', 'access.roles.delete']);
    await userEvent.click(await screen.findByRole('button', { name: 'Actions for Store manager' }));
    expect(await screen.findByRole('menuitem', { name: 'Duplicate' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Delete' })).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');

    await userEvent.click(screen.getByRole('button', { name: 'Actions for Inventory auditor' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    expect(await screen.findByText(/Can't delete "Inventory auditor" yet/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View 2 staff users' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await userEvent.click(screen.getByRole('button', { name: 'Actions for Pricing analyst' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Delete role' }));
    await vi.waitFor(() => expect(sent.some((r) => r.method === 'DELETE')).toBe(true));
  });

  it('error banner with Retry', async () => {
    fakeBackend({ 'GET /access/roles': { status: 500, body: { status: 500 } } });
    render(['*']);
    expect(await screen.findByText(/Couldn't load roles/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });
});
