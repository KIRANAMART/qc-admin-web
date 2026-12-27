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

const entries = [
  auditEntry(),
  auditEntry({
    id: 'e2',
    actor: null,
    action: 'auth.login_failed',
    subject_type: 'staff_user',
    subject_id: 'u-priya',
    changes: {},
    reason: 'wrong_password',
    ip_address: '157.48.9.201'
  }),
  auditEntry({
    id: 'e3',
    action: 'role.created',
    subject_type: 'role',
    subject_id: 'r-pricing',
    changes: {
      name: { from: null, to: 'Pricing analyst' },
      scope_level: { from: null, to: 'city' }
    }
  })
];

function render(search = '', permissions = ['*'], onUrlUpdate?: (e: UrlUpdateEvent) => void) {
  return renderWithQuery(
    <NuqsTestingAdapter searchParams={search} onUrlUpdate={onUrlUpdate}>
      <AuditLogView viewer={{ isSuperAdmin: true, permissions }} />
    </NuqsTestingAdapter>
  );
}

describe('AuditLogView (IAM-W4.1)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('asks once for the last 30 days, not again with every render', async () => {
    const sent = fakeBackend({
      'GET /access/audit-log': { body: page(entries) },
      'GET /access/users': { body: { data: [], meta: {} } }
    });
    render('?range=30d&record=u-ravi');
    await screen.findByRole('button', { name: 'Staff user · u-ravi' });
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(sent.filter(({ path }) => path === '/access/audit-log')).toHaveLength(1);
  });

  it('lists entries newest first with actor, module, action, record and IP', async () => {
    fakeBackend({
      'GET /access/audit-log': { body: page(entries, 'c2') },
      'GET /access/users': { body: { data: [], meta: {} } }
    });
    render();
    await screen.findByRole('button', { name: 'Staff user · u-ravi' });
    const table = screen.getByRole('table', { name: 'Audit log' });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(3);
    expect(within(rows[0]!).getByText('21 Dec, 09:12')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('Anish Rai')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('IAM')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('Role changed')).toBeInTheDocument();
    expect(
      within(rows[0]!).getByRole('button', { name: 'Staff user · u-ravi' })
    ).toBeInTheDocument();
    expect(within(rows[1]!).getByText('Unknown')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('Sign-in failed')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
  });

  it('sends the URL filters to the API so a shared link shows the same view', async () => {
    const sent = fakeBackend({ 'GET /access/audit-log': { body: page(entries) } });
    render(
      '?actor=system&module=identity&action=auth.*&record=u-ravi&range=custom&from=2026-12-01&to=2026-12-20&cursor=abc',
      ['access.audit.view']
    );
    await screen.findByRole('table', { name: 'Audit log' });
    const req = sent.find((r) => r.path === '/access/audit-log')!;
    expect(Object.fromEntries(req.search)).toEqual({
      actor_id: 'system',
      module: 'identity',
      action: 'auth.*',
      subject_id: 'u-ravi',
      from: '2026-12-01T00:00:00+05:30',
      to: '2026-12-20T23:59:59+05:30',
      cursor: 'abc',
      per_page: '50'
    });
    // No access.users.view: the actor list is not fetched.
    expect(sent.some((r) => r.path === '/access/users')).toBe(false);
  });

  it('moves pages with the cursor in the URL', async () => {
    fakeBackend({ 'GET /access/audit-log': { body: page(entries, 'next-c') } });
    const onUrlUpdate = vi.fn<(e: UrlUpdateEvent) => void>();
    render('', ['access.audit.view'], onUrlUpdate);
    await userEvent.click(await screen.findByRole('button', { name: 'Next' }));
    expect(onUrlUpdate.mock.lastCall?.[0].queryString).toBe('?cursor=next-c');
  });

  it('shows "No entries match" with Clear filters when filters give nothing', async () => {
    fakeBackend({ 'GET /access/audit-log': { body: page([]) } });
    const onUrlUpdate = vi.fn<(e: UrlUpdateEvent) => void>();
    render('?module=pricing&action=role.deleted', ['access.audit.view'], onUrlUpdate);
    expect(await screen.findByText('No entries match these filters')).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: 'Clear filters' }).at(-1)!);
    expect(onUrlUpdate.mock.lastCall?.[0].queryString).toBe('');
  });

  it('shows the empty state for today with a way back to 7 days', async () => {
    fakeBackend({ 'GET /access/audit-log': { body: page([]) } });
    render('?range=today', ['access.audit.view']);
    expect(await screen.findByText('No activity today yet')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show last 7 days' })).toBeInTheDocument();
  });

  it('shows the error with the request id and Retry', async () => {
    fakeBackend({
      'GET /access/audit-log': { status: 500, body: { status: 500, code: 'SERVER_ERROR' } }
    });
    render('', ['access.audit.view']);
    expect(await screen.findByText(/Couldn't load the audit log/)).toBeInTheDocument();
    expect(screen.getByText(/req_test/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('does not query a custom range over 90 days', async () => {
    const sent = fakeBackend({ 'GET /access/audit-log': { body: page(entries) } });
    render('?range=custom&from=2026-01-01&to=2026-12-20', ['access.audit.view']);
    expect(await screen.findByText('Pick at most 90 days.')).toBeInTheDocument();
    expect(sent).toHaveLength(0);
  });

  it('typing a record id updates the URL after a pause and resets paging', async () => {
    fakeBackend({ 'GET /access/audit-log': { body: page(entries) } });
    const onUrlUpdate = vi.fn<(e: UrlUpdateEvent) => void>();
    render('?cursor=abc', ['access.audit.view'], onUrlUpdate);
    await userEvent.type(screen.getAllByLabelText('Record id')[0]!, 'u-ravi');
    await vi.waitFor(() =>
      expect(onUrlUpdate.mock.lastCall?.[0].queryString).toBe('?record=u-ravi')
    );
  });
});
