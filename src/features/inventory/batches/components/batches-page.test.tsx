import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { describe, expect, it, vi } from 'vitest';
import { Toaster } from '@kiranamart/ui-web';
import { paged } from '@/features/catalog-masters/test-utils';
import { sampleStores } from '@/features/pricing/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import {
  batchPage,
  endingBatch,
  inDays,
  mayBuyAll,
  overBatch,
  storeExpiry,
  undatedBatch
} from '../../buying-test-utils';
import { adjustment, stockDetail } from '../../test-utils';
import type { BuyingAbilities } from '../../types';
import { BatchesPage } from './batches-page';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const PATH = '/inventory/batches';

function open(
  search = '?store=BLR-01',
  routes: Parameters<typeof fakeBackend>[0] = {},
  abilities: Partial<BuyingAbilities> = {}
) {
  const sent = fakeBackend({
    'GET /stores': { body: paged(sampleStores) },
    [`GET ${PATH}`]: { body: batchPage() },
    [`GET ${PATH}/by-store`]: { body: { data: [storeExpiry()] } },
    'GET /inventory/stock/i2': {
      body: { data: stockDetail({ stock_item: overBatch.stock_item }) }
    },
    'GET /inventory/stock/i2/batches': { body: { data: [overBatch] } },
    ...routes
  });
  renderWithQuery(
    <NuqsTestingAdapter searchParams={search} hasMemory>
      <BatchesPage abilities={{ ...mayBuyAll, ...abilities }} />
      <Toaster />
    </NuqsTestingAdapter>
  );
  return sent;
}
const table = async () => within(await screen.findByRole('table', { name: 'Batches' }));

describe('BatchesPage (INV-W2.5)', () => {
  it('shows what ends soon, and more days when asked', async () => {
    const sent = open();
    const row = within(await (await table()).findByRole('row', { name: /Marie Gold/ }));
    expect(row.getByText(/5 days/)).toBeVisible();
    expect(screen.getByRole('tab', { name: /Take off.*1/ })).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: /30 days/ }));
    await waitFor(() =>
      expect(sent.findLast(({ path }) => path === PATH)!.search.get('days')).toBe('30')
    );
  });

  it('takes an old batch off the shelf as "expired", with its pieces filled in', async () => {
    const sent = open('?store=BLR-01&status=take_off', {
      [`GET ${PATH}`]: { body: batchPage([overBatch]) },
      'POST /inventory/adjustments': {
        status: 201,
        body: { data: adjustment({ reason: 'expired', quantity: -5 }) }
      }
    });
    await userEvent.click(await (await table()).findByRole('button', { name: 'Take off' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Adjust stock' }));
    expect(await panel.findByRole('textbox', { name: /Pieces to take out/ })).toHaveValue('5');
    await userEvent.click(panel.getByRole('button', { name: 'Take out 5' }));
    await waitFor(() =>
      expect(sent.find(({ method }) => method === 'POST')?.body).toMatchObject({
        reason: 'expired',
        quantity: 5,
        batch_id: 'b2'
      })
    );
  });

  it('corrects a date with a reason', async () => {
    const sent = open(undefined, {
      [`PATCH ${PATH}/b1`]: { body: { data: endingBatch({ sell_until: '2027-03-01' }) } }
    });
    await userEvent.click(await (await table()).findByRole('button', { name: /^Actions for/ }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Correct batch or date' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Correct batch or date' }));
    await userEvent.click(panel.getByRole('button', { name: 'Save' }));
    expect(await panel.findByText('Write a reason, at least 5 letters')).toBeVisible();
    fireEvent.change(panel.getByLabelText(/^Best before/), { target: { value: inDays(90) } });
    await userEvent.type(panel.getByRole('textbox', { name: /^Why/ }), 'Typed wrong');
    await userEvent.click(panel.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText(/last day to sell is 1 Mar 2027/)).toBeVisible();
    expect(sent.find(({ method }) => method === 'PATCH')!.body).toEqual({
      expires_on: inDays(90),
      batch_number: 'B2411-07',
      reason: 'Typed wrong',
      version: 1
    });
  });

  it('takes dates for batches that have none', async () => {
    const sent = open('?store=BLR-01&status=no_date', {
      [`GET ${PATH}`]: { body: batchPage([undatedBatch]) },
      [`PATCH ${PATH}/b3`]: { body: { data: undatedBatch } }
    });
    const date = await screen.findByLabelText(/^Best before, .*Onion/);
    fireEvent.change(date, { target: { value: '2026-01-01' } });
    await userEvent.click(screen.getByRole('button', { name: 'Save 1 date' }));
    expect(await screen.findByText(/^Before the day it came/)).toBeVisible();
    fireEvent.change(date, { target: { value: inDays(40) } });
    await userEvent.click(screen.getByRole('button', { name: 'Save 1 date' }));
    expect(await screen.findByText('1 date saved')).toBeVisible();
    expect(sent.filter(({ method }) => method === 'PATCH')).toHaveLength(1);
  });

  it('hides what a person may not do', async () => {
    open(undefined, {}, { canTakeOff: false, canCorrectBatches: false });
    await userEvent.click(await (await table()).findByRole('button', { name: /^Actions for/ }));
    expect(screen.queryByRole('menuitem', { name: 'Correct batch or date' })).toBeNull();
    expect(screen.queryByRole('menuitem', { name: 'Take off the shelf' })).toBeNull();
  });

  it('shows all stores next to each other', async () => {
    open('?store=all');
    const stores = within(await screen.findByRole('table', { name: 'Expiry by store' }));
    expect(await stores.findByRole('row', { name: /Indiranagar/ })).toBeVisible();
  });
});
