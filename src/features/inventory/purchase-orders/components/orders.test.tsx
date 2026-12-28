import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Toaster } from '@kiranamart/ui-web';
import { paged } from '@/features/catalog-masters/test-utils';
import { sampleStores } from '@/features/pricing/test-utils';
import { fakeBackend, renderWithQuery } from '@/features/staff-users/test-utils';
import {
  mayBuyAll,
  orderDetail,
  orderPage,
  purchaseOrder,
  riceToOrder,
  sentOrder,
  supplierDetail,
  supplierPage,
  toOrder,
  waitingOrder
} from '../../buying-test-utils';
import { OrderCreate } from './order-create';
import { OrderEdit } from './order-edit';
import { OrderPage } from './order-page';
import { OrdersPage } from './orders-page';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace: vi.fn() }) }));
beforeEach(() => {
  push.mockClear();
  // The list of the picker measures itself; jsdom can't.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView ??= () => {};
});

const PATH = '/inventory/purchase-orders';
const products = [toOrder(), riceToOrder];

function open(
  page: ReactElement,
  routes: Parameters<typeof fakeBackend>[0] = {},
  search = '?store=BLR-01'
) {
  const sent = fakeBackend({
    'GET /stores': { body: paged(sampleStores) },
    'GET /inventory/suppliers': { body: supplierPage() },
    'GET /inventory/suppliers/sup1': { body: { data: supplierDetail() } },
    [`GET ${PATH}`]: { body: orderPage() },
    [`GET ${PATH}/products`]: ({ search: query }) => {
      const ids = query.getAll('pack_size_ids[]');
      const data = products.filter(({ pack_size: { id } }) => ids.length === 0 || ids.includes(id));
      return { body: { data } };
    },
    ...routes
  });
  renderWithQuery(
    <NuqsTestingAdapter searchParams={search} hasMemory>
      {page}
      <Toaster />
    </NuqsTestingAdapter>
  );
  return sent;
}
const writes = (sent: ReturnType<typeof open>) => sent.filter(({ method }) => method !== 'GET');
const box = (name: RegExp) => screen.findByRole('textbox', { name });

describe('purchase orders (INV-W2.2, W2.3)', () => {
  it('lists open orders and who has to act', async () => {
    const sent = open(<OrdersPage abilities={mayBuyAll} />);
    const table = within(await screen.findByRole('table', { name: 'Purchase orders' }));
    expect(await table.findByRole('link', { name: 'PO-000046' })).toBeVisible();
    expect(sent.find(({ path }) => path === PATH)!.search.get('tab')).toBe('open');
    await userEvent.click(screen.getByRole('tab', { name: /^To approve/ }));
    await waitFor(() =>
      expect(sent.findLast(({ path }) => path === PATH)!.search.get('tab')).toBe('to_approve')
    );
  });

  it('makes a draft from a supplier and saves it once', async () => {
    const saved = orderDetail();
    const sent = open(<OrderCreate items={[]} supplierId='sup1' abilities={mayBuyAll} />, {
      [`POST ${PATH}`]: { status: 201, body: { data: saved } }
    });
    await userEvent.type(await screen.findByRole('searchbox', { name: 'Add a product' }), 'marie');
    await userEvent.click(await screen.findByRole('button', { name: /Marie Gold/ }));
    const pieces = await box(/^Pieces, .*Marie Gold/);
    expect(pieces).toHaveValue('34');
    await userEvent.clear(pieces);
    await userEvent.type(pieces, '0');
    await userEvent.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(await screen.findByText('Whole number from 1 to 9,999')).toBeVisible();
    expect(writes(sent)).toEqual([]);

    await userEvent.clear(pieces);
    await userEvent.type(pieces, '20');
    await userEvent.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(await screen.findByText('PO-000046 saved as a draft')).toBeVisible();
    const [create, ...more] = writes(sent);
    expect(more).toEqual([]);
    expect(create!.body).toMatchObject({
      store_id: 's1',
      supplier_id: 'sup1',
      lines: [{ pack_size_id: 'p1', pieces: 20, price_paise: 2700 }],
      idempotency_key: expect.stringMatching(/.{16,}/)
    });
  });

  it('brings the products of the low stock page, priced once a supplier is chosen', async () => {
    const sent = open(<OrderCreate items={['p1', 'p2']} supplierId={null} abilities={mayBuyAll} />);
    await userEvent.click(await screen.findByRole('combobox', { name: /^Supplier/ }));
    await userEvent.click(await screen.findByRole('option', { name: /Nandi/ }));
    expect(await box(/^Pieces, .*Marie Gold/)).toHaveValue('34');
    expect(await box(/^Price without GST, .*Basmati/)).toHaveValue('480.00');
    const asked = sent.findLast(({ path }) => path === `${PATH}/products`)!;
    expect(asked.search.getAll('pack_size_ids[]')).toEqual(['p1', 'p2']);
  });

  it('asks for an approval above the limit when the person may not approve', async () => {
    const big = orderDetail(purchaseOrder(), { can_send: false });
    const sent = open(
      <OrderEdit id='PO-000046' abilities={{ ...mayBuyAll, canApproveOrders: false }} />,
      {
        [`GET ${PATH}/PO-000046`]: { body: { data: orderDetail() } },
        [`PUT ${PATH}/po1`]: { body: { data: big } },
        [`POST ${PATH}/po1/ask-for-approval`]: { body: { data: big } }
      }
    );
    const pieces = await box(/^Pieces, .*Basmati/);
    await userEvent.clear(pieces);
    await userEvent.type(pieces, '60');
    await userEvent.click(screen.getByRole('button', { name: 'Ask for approval' }));
    expect(await screen.findByText('PO-000046 is sent for approval')).toBeVisible();
    expect(writes(sent).map(({ method, path }) => `${method} ${path}`)).toEqual([
      `PUT ${PATH}/po1`,
      `POST ${PATH}/po1/ask-for-approval`
    ]);
  });

  it('approves and sends a waiting order', async () => {
    const sent = open(<OrderPage id='PO-000047' abilities={mayBuyAll} />, {
      [`GET ${PATH}/PO-000047`]: { body: { data: orderDetail(waitingOrder) } },
      [`POST ${PATH}/po2/send`]: { body: { data: orderDetail(sentOrder({ id: 'po2' })) } }
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Approve and send' }));
    const question = within(await screen.findByRole('dialog'));
    expect(question.getByText('orders@nandi.example')).toBeVisible();
    await userEvent.click(question.getByRole('button', { name: 'Approve and send' }));
    expect(await screen.findByText('PO-000047 is approved and sent')).toBeVisible();
    expect(writes(sent)[0]!.body).toEqual({ version: 1, by: 'email' });
  });

  it('says why a sent order can not be cancelled while it is received', async () => {
    open(<OrderPage id='PO-000046' abilities={mayBuyAll} />, {
      [`GET ${PATH}/PO-000046`]: { body: { data: orderDetail(sentOrder()) } },
      [`POST ${PATH}/po1/cancel`]: {
        status: 409,
        body: {
          status: 409,
          code: 'PURCHASE_ORDER_BEING_COUNTED',
          detail: 'Somebody receives this order now.',
          receipt: { id: 'g1', number: 'GR-000037' }
        }
      }
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel order' }));
    const question = within(await screen.findByRole('dialog'));
    await userEvent.type(question.getByRole('textbox'), 'Ordered twice');
    await userEvent.click(question.getByRole('button', { name: 'Cancel order' }));
    expect(await screen.findByText(/Somebody receives this order now/)).toBeVisible();
    expect(screen.getByRole('link', { name: /GR-000037|Open/ })).toHaveAttribute(
      'href',
      expect.stringContaining('/inward/GR-000037')
    );
  });
});
