import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { auditEntry, page } from '../test-utils';
import { AuditLogView } from './audit-log-view';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@kiranamart/ui-web', async (original) => ({
  ...(await original<typeof import('@kiranamart/ui-web')>()),
  toast: { success: vi.fn(), error: vi.fn() }
}));

const updated = auditEntry({
  changes: {
    roles: { from: ['Store manager'], to: ['City head'] },
    password: { from: '[redacted]', to: '[redacted]' }
  },
  reason: 'Promoted to Pune'
});
const created = auditEntry({
  id: 'e3',
  action: 'role.created',
  subject_type: 'role',
  subject_id: 'r-pricing',
  changes: { name: { from: null, to: 'Pricing analyst' } }
});

function render(search: string, onUrlUpdate?: (e: UrlUpdateEvent) => void, permissions = ['*']) {
  return renderWithQuery(
    <NuqsTestingAdapter searchParams={search} onUrlUpdate={onUrlUpdate}>
      <AuditLogView viewer={{ isSuperAdmin: true, permissions }} />
    </NuqsTestingAdapter>
  );
}

describe('AuditEntryDrawer (IAM-W4.2)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('opens from a row and puts the entry in the URL', async () => {
    fakeBackend({
      'GET /access/audit-log': { body: page([updated, created]) },
      'GET /access/audit-log/e1': { body: { data: updated } },
      'GET /access/users': { body: { data: [] } }
    });
    const onUrlUpdate = vi.fn<(e: UrlUpdateEvent) => void>();
    render('', onUrlUpdate);
    await userEvent.click(await screen.findByRole('button', { name: 'Staff user · u-ravi' }));
    expect(onUrlUpdate.mock.lastCall?.[0].queryString).toBe('?entry=e1');
  });

  it('shows meta, before/after and hides secrets for a shared link', async () => {
    fakeBackend({
      'GET /access/audit-log': { body: page([]) },
      'GET /access/audit-log/e1': { body: { data: updated } },
      'GET /access/users': { body: { data: [] } }
    });
    render('?entry=e1');
    const drawer = await screen.findByRole('dialog');
    expect(await within(drawer).findByText('Staff user · u-ravi')).toBeInTheDocument();
    expect(within(drawer).getByText('IAM · 21 Dec 2026, 09:12:31 IST')).toBeInTheDocument();
    expect(within(drawer).getByRole('link', { name: 'Anish Rai' })).toHaveAttribute(
      'href',
      '/dashboard/access/users/u-anish'
    );
    expect(within(drawer).getByText('Chrome 131 on Windows')).toBeInTheDocument();
    expect(within(drawer).getByText('req-7c2e-91ab')).toBeInTheDocument();
    const table = within(drawer).getByRole('table');
    expect(within(table).getByRole('columnheader', { name: 'Before' })).toBeInTheDocument();
    expect(within(table).getByText('Store manager')).toBeInTheDocument();
    expect(within(table).getByText('City head')).toBeInTheDocument();
    expect(within(table).getAllByText('Changed (hidden)')).toHaveLength(2);
    expect(within(drawer).getByText('Reason: Promoted to Pune')).toBeInTheDocument();
    expect(within(drawer).getByRole('link', { name: 'Open record' })).toHaveAttribute(
      'href',
      '/dashboard/access/users/u-ravi'
    );
  });

  it('shows After only for a created record', async () => {
    fakeBackend({
      'GET /access/audit-log': { body: page([]) },
      'GET /access/audit-log/e3': { body: { data: created } }
    });
    render('?entry=e3', undefined, ['access.audit.view']);
    const drawer = await screen.findByRole('dialog');
    const table = await within(drawer).findByRole('table');
    expect(within(table).queryByRole('columnheader', { name: 'Before' })).toBeNull();
    expect(within(table).getByRole('columnheader', { name: 'After' })).toBeInTheDocument();
    expect(within(drawer).getByText('Values when created')).toBeInTheDocument();
    // No access.users.view: the actor is plain text.
    expect(within(drawer).queryByRole('link', { name: 'Anish Rai' })).toBeNull();
  });

  it('says not found (or out of scope) for a 404', async () => {
    fakeBackend({
      'GET /access/audit-log': { body: page([]) },
      'GET /access/audit-log/nope': { status: 404, body: { status: 404, code: 'NOT_FOUND' } }
    });
    render('?entry=nope', undefined, ['access.audit.view']);
    expect(await screen.findByText('Entry not found')).toBeInTheDocument();
    expect(screen.getByText(/outside your access scope/)).toBeInTheDocument();
  });

  it('moves to the next entry with the Down key', async () => {
    fakeBackend({
      'GET /access/audit-log': { body: page([updated, created]) },
      'GET /access/audit-log/e1': { body: { data: updated } },
      'GET /access/audit-log/e3': { body: { data: created } }
    });
    const onUrlUpdate = vi.fn<(e: UrlUpdateEvent) => void>();
    render('?entry=e1', onUrlUpdate, ['access.audit.view']);
    // The list behind the modal drawer is aria-hidden: wait for its rows, then use the keys.
    await screen.findByRole('button', { name: 'Role · r-pricing', hidden: true });
    const drawer = await screen.findByRole('dialog');
    await within(drawer).findByText('Staff user · u-ravi');
    await userEvent.keyboard('{ArrowDown}');
    expect(onUrlUpdate.mock.lastCall?.[0].queryString).toBe('?entry=e3');
  });
});
