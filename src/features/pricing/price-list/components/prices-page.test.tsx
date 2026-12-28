import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { categoryList, paged } from '@/features/catalog-masters/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import {
  indiranagar,
  mayAll,
  mayLook,
  packSize,
  priceItem,
  priceList,
  sampleStores,
  storePrice,
  whitefield
} from '../../test-utils';
import type { PriceListItem, PricingAbilities, StorePrice } from '../../types';
import { PricesPage } from './prices-page';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const items = [
  priceItem(),
  priceItem(
    { price_paise: null, set_by: null, by_rule: null, percent_off: null, version: 0 },
    {
      id: 'p2',
      sku: 'PR-000300-1',
      label: '100 g',
      product: { id: 'pr2', number: 'PR-000300', name: 'Lemon Soap', brand: 'Mysore' }
    }
  )
];

function open({
  search = '?store=BLR-01',
  abilities = mayAll,
  data = items,
  stores = [storePrice(), storePrice({ version: 2 }, whitefield)] as StorePrice[],
  size = {},
  routes = {}
}: {
  search?: string;
  abilities?: PricingAbilities;
  data?: PriceListItem[];
  stores?: StorePrice[];
  size?: object;
  routes?: Parameters<typeof fakeBackend>[0];
} = {}) {
  const sent = fakeBackend({
    'GET /stores': { body: paged(sampleStores) },
    'GET /pricing/prices': { body: priceList(data, { no_price: 1, hand: 0 }) },
    'GET /pricing/prices/p1': { body: { data: { pack_size: packSize(size), stores } } },
    'GET /pricing/mrp-requests': { body: paged([], 2) },
    'GET /catalog/categories': { body: categoryList() },
    'GET /catalog/brands': { body: paged([]) },
    ...routes
  });
  renderWithQuery(
    <NuqsTestingAdapter searchParams={search} hasMemory>
      <PricesPage abilities={abilities} />
    </NuqsTestingAdapter>
  );
  return sent;
}

const table = () => screen.findByRole('table', { name: 'Prices' });
const price = () => screen.findByRole('textbox', { name: /Selling price/ });
const type = async (text: string) => {
  const box = await price();
  await userEvent.clear(box);
  await userEvent.type(box, text);
};
const save = (name: string | RegExp = 'Save price') => screen.getByRole('button', { name });

describe('PricesPage (PRC-W1.1)', () => {
  beforeEach(() => {
    localStorage.clear();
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

  it('shows the prices of one store', async () => {
    const sent = open();
    const rows = within(await table());
    expect(await rows.findByText('Marie Gold')).toBeInTheDocument();
    expect(rows.getByText('5% off')).toBeInTheDocument();
    expect(rows.getByText('Snacks, all stores')).toBeInTheDocument();
    expect(rows.getByText('No price')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'No price 1' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'MRP requests (2)' })).toBeInTheDocument();
    const asked = sent.find(({ path }) => path === '/pricing/prices')!;
    expect(asked.search.get('store_id')).toBe(indiranagar.id);
  });

  it('lets staff without the right only look', async () => {
    open({ abilities: mayLook });
    const rows = within(await table());
    await rows.findByText('Marie Gold');
    expect(rows.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(rows.queryByRole('button', { name: /Actions for/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Download prices' })).toBeInTheDocument();
  });

  it('asks for a store first when there is none', async () => {
    open({ routes: { 'GET /stores': { body: paged([]) } } });
    expect(await screen.findByText('Add a dark store first')).toBeInTheDocument();
  });
  it('tells when the store of the link is not there', async () => {
    open({ search: '?store=XXX-09' });
    expect(await screen.findByText('Store not found')).toBeInTheDocument();
  });
  it('tells when nothing matches, and clears the filters', async () => {
    const sent = open({ search: '?store=BLR-01&q=dragon', data: [] });
    expect(await screen.findByText('No products match')).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: 'Clear filters' }).at(-1)!);
    await waitFor(() => expect(sent.at(-1)!.search.has('search')).toBe(false));
  });
  it('shows an error with the request id, and tries again', async () => {
    let calls = 0;
    open({
      routes: {
        'GET /pricing/prices': () =>
          calls++ === 0 ? { status: 500, body: {} } : { body: priceList(items) }
      }
    });
    expect(await screen.findByText(/req_test/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await within(await table()).findByText('Marie Gold')).toBeInTheDocument();
  });

  it('sets a price: rupees in the box, paise to the backend', async () => {
    const sent = open({
      search: '?store=BLR-01&set=p1',
      routes: {
        'PUT /pricing/prices/p1': {
          body: { data: { pack_size: packSize(), stores: [storePrice({ version: 5 })] } }
        }
      }
    });
    await type('32.50');
    expect(screen.getByText('7% off MRP')).toBeInTheDocument();
    await userEvent.click(save());
    await waitFor(() =>
      expect(sent.find(({ method }) => method === 'PUT')?.body).toEqual({
        store_id: 's1',
        version: 4,
        price_paise: 3250
      })
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('refuses a price above the MRP before anything is sent', async () => {
    const sent = open({ search: '?store=BLR-01&set=p1' });
    await type('36');
    await userEvent.click(save());
    expect(await screen.findByText(/More than the MRP of ₹35.00/)).toBeInTheDocument();
    expect(await price()).toHaveFocus();
    expect(sent.some(({ method }) => method === 'PUT')).toBe(false);
  });

  it('asks once more for a price far from the one of now', async () => {
    const answers = [
      { status: 409, body: { status: 409, code: 'PRICE_NEEDS_CONFIRMATION', detail: 'Unusual.' } },
      { body: { data: { pack_size: packSize(), stores: [storePrice({ version: 5 })] } } }
    ];
    const sent = open({
      search: '?store=BLR-01&set=p1',
      routes: { 'PUT /pricing/prices/p1': () => answers.shift() }
    });
    await type('3.30');
    await userEvent.click(save('Save below cost'));
    expect(await screen.findByText(/90% less than now/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Yes, save ₹3.30' }));
    await waitFor(() =>
      expect(sent.filter(({ method }) => method === 'PUT').at(-1)!.body).toMatchObject({
        price_paise: 330,
        confirm_unusual: true
      })
    );
  });

  it('keeps what was typed when a colleague was faster', async () => {
    open({
      search: '?store=BLR-01&set=p1',
      routes: {
        'PUT /pricing/prices/p1': {
          status: 409,
          body: { status: 409, code: 'PRICE_VERSION_CONFLICT', detail: 'Ravi changed it.' }
        }
      }
    });
    await type('32');
    await userEvent.click(save());
    expect(await screen.findByText(/Ravi changed it/)).toBeInTheDocument();
    expect(await price()).toHaveValue('32');
    expect(save()).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Load the new price' }));
    await waitFor(() => expect(save()).toBeEnabled());
  });

  it('sets the price in all stores of the city', async () => {
    const sent = open({
      search: '?store=BLR-01&set=p1',
      routes: {
        'PUT /pricing/prices/p1': {
          body: { data: { pack_size: packSize(), stores: [storePrice({ version: 5 })] } }
        }
      }
    });
    await type('32');
    await userEvent.click(screen.getByRole('radio', { name: /All 2 stores in Bengaluru/ }));
    expect(await screen.findByText(/Changes 2 of 2 stores: 2 go down/)).toBeInTheDocument();
    await userEvent.click(save('Save in 2 stores'));
    await waitFor(() =>
      expect(sent.find(({ method }) => method === 'PUT')?.body).toMatchObject({
        also_store_ids: ['s2'],
        price_paise: 3200
      })
    );
  });

  it('locks the price of a brand that is sold at MRP only', async () => {
    open({ search: '?store=BLR-01&set=p1', size: { price_rule: 'mrp_only' } });
    expect(await price()).toBeDisabled();
    expect(await price()).toHaveValue('35.00');
    expect(screen.getByText(/Britannia is sold at MRP only/)).toBeInTheDocument();
  });
});
