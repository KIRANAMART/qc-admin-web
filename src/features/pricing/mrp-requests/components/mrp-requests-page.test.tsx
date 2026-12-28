import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { describe, expect, it } from 'vitest';
import { paged } from '@/features/catalog-masters/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { mrpRequest } from '../../test-utils';
import { MrpRequestsPage } from './mrp-requests-page';

function open(search: string, routes: Parameters<typeof fakeBackend>[0] = {}) {
  const sent = fakeBackend({
    'GET /pricing/mrp-requests': { body: paged([mrpRequest()]) },
    'GET /pricing/mrp-requests/m1': { body: { data: mrpRequest() } },
    ...routes
  });
  renderWithQuery(
    <NuqsTestingAdapter searchParams={search} hasMemory>
      <MrpRequestsPage />
    </NuqsTestingAdapter>
  );
  return sent;
}
const panel = async () => within(await screen.findByRole('dialog', { name: 'Check new MRP' }));

describe('MrpRequestsPage (PRC-W1.1)', () => {
  it('has an empty state', async () => {
    open('', { 'GET /pricing/mrp-requests': { body: paged([]) } });
    expect(await screen.findByText(/No .*requests|Nothing/)).toBeInTheDocument();
  });

  it('approves only after the photo was read', async () => {
    const sent = open('?id=m1', {
      'POST /pricing/mrp-requests/m1/approve': {
        body: { data: mrpRequest({ status: 'approved' }) }
      }
    });
    const dialog = await panel();
    expect(await dialog.findByText('₹37.00')).toBeInTheDocument();
    const approve = dialog.getByRole('button', { name: /Approve/ });
    expect(approve).toBeDisabled();
    await userEvent.click(dialog.getByRole('checkbox'));
    await userEvent.click(approve);
    await waitFor(() => expect(sent.some(({ path }) => path.endsWith('/approve'))).toBe(true));
  });

  it('locks a request that a colleague decided', async () => {
    open('?id=m1', {
      'POST /pricing/mrp-requests/m1/approve': {
        status: 409,
        body: { status: 409, code: 'MRP_REQUEST_DECIDED', detail: 'Ravi approved it already.' }
      }
    });
    const dialog = await panel();
    await userEvent.click(await dialog.findByRole('checkbox'));
    await userEvent.click(dialog.getByRole('button', { name: /Approve/ }));
    expect(await dialog.findByText('Ravi approved it already.')).toBeInTheDocument();
    expect(dialog.queryByRole('button', { name: /Approve/ })).not.toBeInTheDocument();
  });
});
