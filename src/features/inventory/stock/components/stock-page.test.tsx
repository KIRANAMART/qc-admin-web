import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { describe, expect, it, vi } from 'vitest';
import { Toaster } from '@kiranamart/ui-web';
import { categoryList, paged, sampleBrands } from '@/features/catalog-masters/test-utils';
import { indiranagar, sampleStores } from '@/features/pricing/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import {
  adjustment,
  mayAllStock,
  onion,
  sampleStock,
  stockBatch,
  stockDetail,
  stockItem,
  stockPage
} from '../../test-utils';
import type { InventoryAbilities } from '../../types';
import { StockPage } from './stock-page';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const STOCK = '/inventory/stock';

function open(
  search = '?store=BLR-01',
  abilities: Partial<InventoryAbilities> = {},
  routes: Parameters<typeof fakeBackend>[0] = {}
) {
  const sent = fakeBackend({
    [`GET ${STOCK}`]: ({ search: query }) => ({
      body: stockPage(
        sampleStock.filter(
          ({ status, pack_size: size }) =>
            (!query.get('status') || status === query.get('status')) &&
            size!.product.name.toLowerCase().includes(query.get('search') ?? '')
        )
      )
    }),
    [`GET ${STOCK}/i1`]: { body: { data: stockDetail() } },
    [`GET ${STOCK}/i1/batches`]: { body: { data: [stockBatch({ stock_item: stockItem() })] } },
    [`GET ${STOCK}/i3`]: { body: { data: stockDetail({ stock_item: onion }) } },
    [`GET ${STOCK}/i3/reserved`]: {
      body: {
        data: [
          {
            kind: 'order',
            id: 'o1',
            number: 'KM-104233',
            pieces: 12,
            since: '2026-12-28T04:00:00+00:00'
          }
        ]
      }
    },
    'GET /stores': { body: paged(sampleStores) },
    'GET /catalog/categories': { body: categoryList() },
    'GET /catalog/brands': { body: paged(sampleBrands) },
    ...routes
  });
  renderWithQuery(
    <NuqsTestingAdapter searchParams={search} hasMemory>
      <StockPage abilities={{ ...mayAllStock, ...abilities }} />
      <Toaster />
    </NuqsTestingAdapter>
  );
  return sent;
}
const table = async () => within(await screen.findByRole('table', { name: 'Stock' }));
const writes = (sent: ReturnType<typeof fakeBackend>) =>
  sent.filter(({ method }) => method !== 'GET');
const panel = async (name: string) => within(await screen.findByRole('dialog', { name }));

describe('StockPage (INV-W1.1)', () => {
  it('shows on hand, reserved, available and the status of one store', async () => {
    const sent = open();
    const row = within(await (await table()).findByRole('row', { name: /Marie Gold/ }));
    for (const text of ['46', '42', '20', 'In stock']) expect(row.getByText(text)).toBeVisible();
    expect(row.getByRole('link', { name: /Marie Gold/ })).toHaveAttribute(
      'href',
      '/dashboard/inventory/ledger?store=BLR-01&product=i1'
    );
    expect(sent.find(({ path }) => path === STOCK)!.search.get('store_id')).toBe(indiranagar.id);
  });

  it('filters by tab and search', async () => {
    open();
    await userEvent.click(await screen.findByRole('tab', { name: /Low/ }));
    await waitFor(async () => expect((await table()).queryByText(/Marie Gold/)).toBeNull());
    expect((await table()).getByText(/Basmati Rice/)).toBeVisible();
    await userEvent.type(screen.getByRole('searchbox'), 'dragon');
    expect(await screen.findByText('No products match')).toBeVisible();
    await userEvent.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]!);
    expect(await (await table()).findByText(/Basmati Rice/)).toBeVisible();
  });

  it('shows who holds the reserved pieces', async () => {
    open('?store=BLR-01&reserved=i3');
    const holders = await panel('Orders holding this product');
    expect(await holders.findByRole('link', { name: /KM-104233/ })).toHaveAttribute(
      'href',
      '/dashboard/orders/o1'
    );
  });

  it('hides what somebody may not do', async () => {
    open('?store=BLR-01', {
      canAdjust: false,
      canEditStock: false,
      canViewMovements: false,
      canViewCategories: false,
      canViewBrands: false
    });
    const rows = await table();
    await rows.findByRole('row', { name: /Marie Gold/ });
    expect(rows.queryByRole('link', { name: /Marie Gold/ })).toBeNull();
    expect(rows.queryByRole('button', { name: /Actions/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Adjust stock' })).toBeNull();
    expect(screen.queryByRole('combobox', { name: /Category/ })).toBeNull();
  });

  it('says so when a store has nothing yet, and when the list does not load', async () => {
    open('?store=BLR-01', {}, { [`GET ${STOCK}`]: { body: stockPage([]) } });
    expect(await screen.findByText('No stock in this store yet')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Count the store' })).toHaveAttribute(
      'href',
      '/dashboard/inventory/audits?store=BLR-01&start=1'
    );
  });

  it('shows an error with the request id', async () => {
    open('?store=BLR-01', {}, { [`GET ${STOCK}`]: { status: 500 } });
    expect(await screen.findByText(/Couldn't load the stock/)).toHaveTextContent('req_test');
  });
});

describe('Set reorder level', () => {
  const LEVEL = `${STOCK}/i1/reorder-level`;

  it('refuses a wrong number, then saves with the version', async () => {
    const sent = open(
      '?store=BLR-01&level=i1',
      {},
      {
        [`PUT ${LEVEL}`]: {
          body: {
            data: stockItem({ reorder_level: 25, level_version: 4 }),
            meta: { changed_stores: 1 }
          }
        }
      }
    );
    const form = await panel('Set reorder level');
    const level = await form.findByRole('textbox', { name: /Reorder at/ });
    await userEvent.clear(level);
    await userEvent.type(level, '-5');
    await userEvent.click(form.getByRole('button', { name: 'Save level' }));
    expect(await form.findByText('Enter a whole number from 0 to 9,999')).toBeVisible();
    expect(writes(sent)).toEqual([]);
    await userEvent.clear(level);
    await userEvent.type(level, '25');
    await userEvent.click(form.getByRole('button', { name: 'Save level' }));
    expect(await screen.findByText(/reorder at 25/)).toBeVisible();
    expect(writes(sent)).toMatchObject([{ path: LEVEL, body: { reorder_level: 25, version: 3 } }]);
    // Undo sends the old one with the new version.
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() =>
      expect(writes(sent).at(-1)!.body).toEqual({ reorder_level: 20, version: 4 })
    );
  });

  it('keeps what was typed when somebody else changed it', async () => {
    open(
      '?store=BLR-01&level=i1',
      {},
      {
        [`PUT ${LEVEL}`]: {
          status: 409,
          body: { code: 'STOCK_LEVEL_VERSION_CONFLICT', detail: 'Ravi Kumar changed it to 30.' }
        }
      }
    );
    const form = await panel('Set reorder level');
    const level = await form.findByRole('textbox', { name: /Reorder at/ });
    await userEvent.clear(level);
    await userEvent.type(level, '25');
    await userEvent.click(form.getByRole('button', { name: 'Save level' }));
    expect(await form.findByText(/Ravi Kumar changed it to 30/)).toBeVisible();
    expect(level).toHaveValue('25');
    await userEvent.click(form.getByRole('button', { name: 'Load the new level' }));
    await waitFor(() => expect(level).toHaveValue('20'));
  });
});

describe('Adjust stock (INV-W1.2)', () => {
  const start = async (routes: Parameters<typeof fakeBackend>[0] = {}) => {
    const sent = open('?store=BLR-01&adjust=i1', {}, routes);
    const form = await panel('Adjust stock');
    await form.findByRole('group', { name: /Why/ });
    return { sent, form };
  };
  const why = (form: Awaited<ReturnType<typeof panel>>, reason: string) =>
    userEvent.click(form.getByRole('button', { name: reason }));

  it('asks for the reason first, then shows what changes before it saves', async () => {
    const { sent, form } = await start({
      'POST /inventory/adjustments': {
        status: 201,
        body: { data: adjustment({ stock_item: stockItem({ on_hand: 43, available: 39 }) }) }
      }
    });
    expect(form.getByRole('button', { name: 'Choose a reason' })).toBeDisabled();
    await why(form, 'Damaged');
    const pieces = form.getByRole('textbox', { name: /Pieces to take out/ });
    await userEvent.type(pieces, '50');
    await userEvent.click(form.getByRole('button', { name: 'Take out' }));
    expect(await form.findByText(/Only 42 can be taken out/)).toBeVisible();
    expect(writes(sent)).toEqual([]);

    await userEvent.clear(pieces);
    await userEvent.type(pieces, '3');
    const preview = await form.findByRole('status', { name: 'What changes' });
    expect(preview).toHaveTextContent(/On hand46.*43.*Available42.*39.*−₹84.00/);
    await userEvent.click(form.getByRole('button', { name: 'Take out 3' }));
    expect(await screen.findByText('3 pieces taken out. 43 on hand')).toBeVisible();
    expect(writes(sent)).toMatchObject([
      { body: { stock_item_id: 'i1', reason: 'damaged', quantity: 3, seen_on_hand: 46 } }
    ]);
  });

  it('says that a large one waits for approval', async () => {
    const { form } = await start({
      'POST /inventory/adjustments': {
        status: 201,
        body: { data: adjustment({ status: 'waiting', reason: 'found', quantity: 80 }) }
      }
    });
    await why(form, 'Found');
    await userEvent.type(form.getByRole('textbox', { name: /Pieces to add/ }), '80');
    expect(
      await form.findByText(/Above ₹2,000.00, so somebody else has to approve it/)
    ).toBeVisible();
    await userEvent.click(form.getByRole('button', { name: 'Send for approval' }));
    expect(await screen.findByRole('link', { name: 'Open adjustment' })).toHaveAttribute(
      'href',
      '/dashboard/inventory/adjustments?store=BLR-01&id=AD-000214'
    );
  });

  it('a correction needs a direction and a note', async () => {
    const { form } = await start();
    await why(form, 'Correction');
    expect(form.getByRole('radio', { name: 'Take out' })).toBeChecked();
    await userEvent.type(form.getByRole('textbox', { name: /Pieces/ }), '3');
    await userEvent.click(form.getByRole('button', { name: 'Take out 3' }));
    expect(await form.findByText('Write what was wrong, at least 5 letters')).toBeVisible();
  });

  it('shows the numbers of now when an order was packed meanwhile, and keeps the entry', async () => {
    const answers = [
      {
        status: 409,
        body: {
          code: 'STOCK_CHANGED',
          detail: 'The stock changed while you were typing.',
          on_hand: 40,
          reserved: 0,
          available: 40
        }
      },
      { status: 201, body: { data: adjustment() } }
    ];
    const { sent, form } = await start({ 'POST /inventory/adjustments': () => answers.shift() });
    await why(form, 'Damaged');
    await userEvent.type(form.getByRole('textbox', { name: /Pieces/ }), '3');
    await userEvent.click(form.getByRole('button', { name: 'Take out 3' }));
    expect(await form.findByText('The stock changed while you were typing.')).toBeVisible();
    expect(form.getByRole('status', { name: 'What changes' })).toHaveTextContent(/On hand40.*37/);
    await userEvent.click(form.getByRole('button', { name: 'Take out 3' }));
    await waitFor(() => expect(writes(sent)).toHaveLength(2));
    const [first, second] = writes(sent).map(({ body }) => body as Record<string, unknown>);
    expect(second).toMatchObject({ seen_on_hand: 40 });
    // The same key, so a lost answer never takes the pieces out twice.
    expect(second!.idempotency_key).toBe(first!.idempotency_key);
  });
});
