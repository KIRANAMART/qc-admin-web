import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { describe, expect, it, vi } from 'vitest';
import { Toaster } from '@kiranamart/ui-web';
import { categoryList, paged, sampleBrands } from '@/features/catalog-masters/test-utils';
import { sampleStores, whitefield } from '@/features/pricing/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import {
  lowStockLine,
  lowStockPage,
  mayAllStock,
  riceSize,
  stockItem,
  stockPage
} from '../../test-utils';
import type { InventoryAbilities } from '../../types';
import { LowStockPage } from './low-stock-page';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const LOW = '/inventory/low-stock';
const LEVELS = '/inventory/stock/reorder-levels';
const withoutLevel = [
  stockItem({ id: 'n1', reorder_level: null, level_version: 0 }),
  stockItem({ id: 'n2', reorder_level: null, level_version: 0, pack_size: riceSize })
];

function open(
  search = '?store=BLR-01',
  abilities: Partial<InventoryAbilities> = {},
  routes: Parameters<typeof fakeBackend>[0] = {}
) {
  const sent = fakeBackend({
    'GET /stores': { body: paged(sampleStores) },
    'GET /catalog/categories': { body: categoryList() },
    'GET /catalog/brands': { body: paged(sampleBrands) },
    [`GET ${LOW}`]: { body: lowStockPage() },
    'GET /inventory/stock': { body: stockPage(withoutLevel) },
    ...routes
  });
  renderWithQuery(
    <NuqsTestingAdapter searchParams={search} hasMemory>
      <LowStockPage abilities={{ ...mayAllStock, ...abilities }} />
      <Toaster />
    </NuqsTestingAdapter>
  );
  return sent;
}
const table = async () => within(await screen.findByRole('table', { name: 'Low stock' }));

describe('LowStockPage (INV-W1.4)', () => {
  it('lists what runs out; without purchase orders there is nothing to tick', async () => {
    open();
    const rows = await table();
    const onions = within(await rows.findByRole('row', { name: /Onion/ }));
    expect(onions.getByText('Out of stock')).toBeVisible();
    expect(onions.getByText('25')).toBeVisible();
    expect(rows.queryByRole('checkbox')).toBeNull();
    expect(rows.queryByText('Suggested')).toBeNull();
    expect(screen.getByRole('tab', { name: 'Out of stock 1' })).toBeVisible();
    expect(screen.queryByRole('tab', { name: /Enough ordered/ })).toBeNull();
  });

  it('shows all stores together', async () => {
    const sent = open(
      '?store=all',
      {},
      {
        [`GET ${LOW}`]: {
          body: lowStockPage([lowStockLine(), lowStockLine(stockItem({ id: 'w1' }, whitefield))])
        }
      }
    );
    const rows = await table();
    expect(await rows.findByText('Whitefield')).toBeVisible();
    expect(sent.find(({ path }) => path === LOW)!.search.has('store_id')).toBe(false);
    expect(screen.queryByText(/no reorder level/)).toBeNull();
  });

  it('starts a purchase order for one store, once KAN-505 allows it', async () => {
    open(
      '?store=all',
      { canOrder: true },
      {
        [`GET ${LOW}`]: {
          body: lowStockPage([lowStockLine(), lowStockLine(stockItem({ id: 'w1' }, whitefield))])
        }
      }
    );
    const rows = await table();
    await userEvent.click(await rows.findByRole('checkbox', { name: /Onion/ }));
    const bar = within(screen.getByRole('toolbar', { name: 'Selected products' }));
    expect(bar.getByRole('link', { name: 'Create purchase order' })).toHaveAttribute(
      'href',
      '/dashboard/inventory/purchase-orders/new?store=BLR-01&items=p3'
    );
    await userEvent.click(rows.getByRole('checkbox', { name: /Whitefield/ }));
    expect(bar.getByRole('alert')).toHaveTextContent('Now: Indiranagar and Whitefield.');
    expect(bar.getByRole('button', { name: 'Create purchase order' })).toBeDisabled();
  });

  it('sets many levels at once: wrong ones stop all of them', async () => {
    const sent = open(
      '?store=BLR-01',
      {},
      {
        [`PUT ${LEVELS}`]: { body: { data: { changed_products: 2 } } }
      }
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Set levels' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Set reorder levels' }));
    const biscuits = await panel.findByRole('textbox', { name: /Marie Gold/ });
    const rice = panel.getByRole('textbox', { name: /Basmati Rice/ });
    expect(panel.getByRole('button', { name: 'Save levels' })).toBeDisabled();
    await userEvent.type(biscuits, '20');
    await userEvent.type(rice, '-5');
    await userEvent.click(panel.getByRole('button', { name: 'Save 2 levels' }));
    expect(await panel.findByText('Enter a whole number from 0 to 9,999')).toBeVisible();
    expect(sent.some(({ method }) => method === 'PUT')).toBe(false);
    await userEvent.clear(rice);
    await userEvent.type(rice, '15');
    await userEvent.click(panel.getByRole('button', { name: 'Save 2 levels' }));
    expect(await screen.findByText('2 levels saved')).toBeVisible();
    expect(sent.find(({ method }) => method === 'PUT')!.body).toEqual({
      store_id: 's1',
      levels: [
        { stock_item_id: 'n1', reorder_level: 20, version: 0 },
        { stock_item_id: 'n2', reorder_level: 15, version: 0 }
      ]
    });
  });

  it('keeps the levels when saving fails', async () => {
    open('?store=BLR-01&levels=1', {}, { [`PUT ${LEVELS}`]: { status: 500 } });
    const panel = within(await screen.findByRole('dialog', { name: 'Set reorder levels' }));
    const biscuits = await panel.findByRole('textbox', { name: /Marie Gold/ });
    await userEvent.type(biscuits, '20');
    await userEvent.click(panel.getByRole('button', { name: 'Save 1 level' }));
    expect(await panel.findByText(/The levels were not saved/)).toBeVisible();
    expect(biscuits).toHaveValue('20');
  });

  it('is good news when nothing runs low', async () => {
    open('?store=BLR-01', {}, { [`GET ${LOW}`]: { body: lowStockPage([], {}, 0) } });
    expect(await screen.findByText('Nothing is running low')).toBeVisible();
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Set levels' })).toBeNull());
  });
});
