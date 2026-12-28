import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Toaster } from '@kiranamart/ui-web';
import { categoryList, paged } from '@/features/catalog-masters/test-utils';
import { sampleStores } from '@/features/pricing/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import { countPage, countSize, mayAllStock, stockCount, stockPage } from '../../test-utils';
import type { InventoryAbilities } from '../../types';
import { CountsPage } from './counts-page';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const COUNTS = '/inventory/counts';

function open(
  search = '?store=BLR-01',
  abilities: Partial<InventoryAbilities> = {},
  routes: Parameters<typeof fakeBackend>[0] = {}
) {
  const sent = fakeBackend({
    'GET /stores': { body: paged(sampleStores) },
    'GET /catalog/categories': { body: categoryList() },
    'GET /inventory/stock': { body: stockPage() },
    [`GET ${COUNTS}`]: { body: countPage() },
    [`GET ${COUNTS}/size`]: { body: { data: countSize() } },
    [`POST ${COUNTS}`]: { status: 201, body: { data: stockCount({ number: 'SC-000018' }) } },
    ...routes
  });
  renderWithQuery(
    <NuqsTestingAdapter searchParams={search} hasMemory>
      <CountsPage abilities={{ ...mayAllStock, ...abilities }} />
      <Toaster />
    </NuqsTestingAdapter>
  );
  return sent;
}
const panel = async () => within(await screen.findByRole('dialog', { name: 'Start a count' }));

beforeEach(() => {
  push.mockClear();
  // The list of categories measures itself; jsdom can't.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
  Element.prototype.scrollIntoView = vi.fn();
});

describe('CountsPage (INV-W1.3)', () => {
  it('says for each count what is left to do', async () => {
    open();
    const rows = within(await screen.findByRole('table', { name: 'Stock counts' }));
    expect(await rows.findByText('3 differences, −₹677.00')).toBeVisible();
    expect(rows.getByRole('link', { name: 'Review SC-000015' })).toHaveAttribute(
      'href',
      '/dashboard/inventory/audits/SC-000015'
    );
    expect(rows.getByText('18 of 64')).toBeVisible();
    expect(rows.getByText('46 left')).toBeVisible();
    expect(rows.getByRole('link', { name: 'Go on SC-000016' })).toBeVisible();
    expect(rows.getByRole('link', { name: 'Open SC-000011' })).toBeVisible();
  });

  it('starts a count of a category', async () => {
    const sent = open();
    await userEvent.click(await screen.findByRole('button', { name: 'Start a count' }));
    const form = await panel();
    await userEvent.click(form.getByRole('button', { name: 'Start counting' }));
    expect(await form.findByText('Choose at least one category')).toBeVisible();
    await userEvent.click(form.getByRole('combobox', { name: /Categories/ }));
    await userEvent.click(await screen.findByRole('option', { name: /^Milk/ }));
    expect(await form.findByText('42 pack sizes, about 21 minutes for one person')).toBeVisible();
    await userEvent.click(form.getByRole('button', { name: 'Start counting' }));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/dashboard/inventory/audits/SC-000018'));
    expect(sent.find(({ method }) => method === 'POST')!.body).toEqual({
      store_id: 's1',
      scope: 'categories',
      category_ids: ['milk']
    });
  });

  it('does not start what is being counted already', async () => {
    const overlap = {
      id: 'c2',
      number: 'SC-000016',
      title: 'Dairy, bread and eggs',
      started_by_name: 'Rahul Nair',
      products: 64
    };
    open(
      '?store=BLR-01&start=1',
      {},
      {
        [`GET ${COUNTS}/size`]: { body: { data: countSize({ overlap }) } }
      }
    );
    const form = await panel();
    await userEvent.click(form.getByRole('radio', { name: 'Whole store' }));
    expect(await form.findByText(/is being counted already/)).toBeVisible();
    expect(form.getByRole('link', { name: 'Open that count' })).toHaveAttribute(
      'href',
      '/dashboard/inventory/audits/SC-000016'
    );
    expect(form.getByRole('button', { name: 'Start counting' })).toBeDisabled();
  });

  it('counts chosen products; without the catalog there are no categories to choose', async () => {
    const sent = open('?store=BLR-01&start=1', { canViewCategories: false });
    const form = await panel();
    expect(form.queryByRole('radio', { name: 'One or more categories' })).toBeNull();
    await userEvent.type(form.getByRole('searchbox', { name: 'Product' }), 'rice');
    await userEvent.click(await form.findByRole('button', { name: /Basmati Rice/ }));
    expect(
      within(form.getByRole('list', { name: 'Chosen products' })).getByText(/Basmati Rice/)
    ).toBeVisible();
    await userEvent.click(form.getByRole('button', { name: 'Start counting' }));
    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(sent.find(({ method }) => method === 'POST')!.body).toMatchObject({
      scope: 'products',
      pack_size_ids: ['p2']
    });
  });

  it('only shows them to those who may not start one', async () => {
    open('?store=BLR-01&start=1', {
      canStartCounts: false,
      canCount: false,
      canApproveCounts: false
    });
    expect(await screen.findAllByRole('link', { name: 'Open SC-000015' })).not.toHaveLength(0);
    expect(screen.queryByRole('button', { name: 'Start a count' })).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
