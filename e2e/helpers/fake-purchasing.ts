import type { Page, Route } from '@playwright/test';
import { paged } from '../../src/features/catalog-masters/test-utils';
import {
  batchPage,
  deliveryPage,
  endingBatch,
  expectedDelivery,
  finishedReceipt,
  orderDetail,
  orderLine,
  orderPage,
  overBatch,
  purchaseOrder,
  receipt,
  receiptDetail,
  receiptLine,
  receiptPage,
  riceOrderLine,
  riceReceiptLine,
  riceToOrder,
  sentOrder,
  storeExpiry,
  supplier,
  supplierDetail,
  supplierPage,
  toOrder,
  undatedBatch,
  waitingOrder
} from '../../src/features/inventory/buying-test-utils';
import { sellUntil } from '../../src/features/inventory/shared/lib/sell-until';
import type {
  CountGoodsBody,
  CreateOrderBody,
  GoodsReceipt,
  GoodsReceiptLine,
  PurchaseOrder,
  PurchaseOrderLine,
  Supplier
} from '../../src/features/inventory/types';
import { sampleStores } from '../../src/features/pricing/test-utils';

const ADMIN = '**/api/backend/admin/v1';
const PATH = '/admin/v1/inventory/';

const gst = (paise: number) => Math.floor((paise * 5 + 50) / 100);

/**
 * Suppliers, purchase orders, goods inward and batches behind a faked /admin/v1 that remembers one
 * order and one delivery. Returns the writes. Use it after fakeInventory: the last one wins.
 */
export async function fakePurchasing(page: Page) {
  const state = {
    suppliers: supplierPage().data as Supplier[],
    order: purchaseOrder() as PurchaseOrder,
    orderLines: [orderLine(), riceOrderLine] as PurchaseOrderLine[],
    receipt: null as GoodsReceipt | null,
    lines: [receiptLine(), riceReceiptLine] as GoodsReceiptLine[],
    /** True = requests of a count fail, like in a cellar. */
    offline: false,
    sent: [] as { method: string; path: string; body: Record<string, unknown> }[]
  };
  const ok = (route: Route, data: unknown, status = 200) =>
    route.fulfill({ status, json: { data } });
  const detail = () =>
    orderDetail(state.order, { lines: state.orderLines, can_send: state.order.status === 'draft' });

  const saveOrder = ({ lines, note, expected_on: day }: Omit<CreateOrderBody, 'store_id'>) => {
    const known = { p1: orderLine(), p2: riceOrderLine } as Record<string, PurchaseOrderLine>;
    state.orderLines = lines.map(({ pack_size_id: id, pieces, price_paise: price }) => ({
      ...known[id]!,
      pieces,
      price_paise: price,
      goods_paise: pieces * price,
      gst_paise: gst(pieces * price)
    }));
    const add = (field: 'pieces' | 'goods_paise' | 'gst_paise') =>
      state.orderLines.reduce((sum, line) => sum + line[field], 0);
    state.order = purchaseOrder({
      products: lines.length,
      pieces: add('pieces'),
      goods_paise: add('goods_paise'),
      gst_paise: add('gst_paise'),
      total_paise: add('goods_paise') + add('gst_paise'),
      note: note ?? null,
      expected_on: day ?? state.order.expected_on
    });
    state.lines = state.lines
      .filter(({ pack_size: size }) => lines.some((line) => line.pack_size_id === size!.id))
      .map((line) => ({
        ...line,
        expected: lines.find((one) => one.pack_size_id === line.pack_size!.id)!.pieces
      }))
      .map((line) => ({ ...line, may_keep: Math.floor(line.expected * 1.1) }));
  };

  const count = (id: string, body: CountGoodsBody) => {
    state.lines = state.lines.map((line) =>
      line.id === id
        ? {
            ...line,
            came: body.came,
            refused: body.refused ?? 0,
            refuse_reason: body.refuse_reason ?? null,
            batches: (body.batches ?? []).map((batch) => ({
              pieces: batch.pieces,
              batch_number: batch.batch_number ?? state.receipt!.number,
              expires_on: batch.expires_on ?? null,
              sell_until: batch.expires_on
                ? sellUntil(batch.expires_on, line.shelf_life_days)
                : null,
              mrp_paise: batch.mrp_paise ?? line.mrp_paise,
              mrp_is_higher: false
            })),
            counted_by_name: 'Rahul Nair',
            counted_at: '2026-12-28T04:40:00+00:00'
          }
        : line
    );
    const counted = state.lines.filter(({ came }) => came !== null);
    state.receipt = {
      ...state.receipt!,
      counted_products: counted.length,
      refused_pieces: counted.reduce((sum, { refused }) => sum + refused, 0),
      pieces: counted.reduce((sum, { came, refused }) => sum + came! - refused, 0)
    };
    return state.lines.find((line) => line.id === id);
  };

  page.on('request', (request) => {
    const [, path] = request.url().split(PATH);
    if (path && request.method() !== 'GET') {
      state.sent.push({ method: request.method(), path, body: request.postDataJSON() ?? {} });
    }
  });
  await page.route(`${ADMIN}/stores/cities?*`, (route) =>
    route.fulfill({ json: paged([sampleStores[0]!.city]) })
  );

  await page.route(new RegExp(`${PATH}suppliers`), (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const id = url.pathname.split('/suppliers/')[1];
    if (request.method() === 'POST') {
      const added = supplier({ ...request.postDataJSON(), id: 'sup9', number: 'SUP-0016' });
      state.suppliers = [...state.suppliers, supplier({ id: 'sup9', name: added.name })];
      return ok(route, added, 201);
    }
    if (id) {
      return ok(route, supplierDetail(state.suppliers.find((one) => one.id === id)));
    }
    const words = (url.searchParams.get('search') ?? '').toLowerCase();
    return route.fulfill({
      json: supplierPage(state.suppliers.filter(({ name }) => name.toLowerCase().includes(words)))
    });
  });

  await page.route(new RegExp(`${PATH}purchase-orders`), (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const [id, step] = (url.pathname.split('/purchase-orders/')[1] ?? '').split('/');
    if (id === 'products') {
      const ids = url.searchParams.getAll('pack_size_ids[]');
      const words = (url.searchParams.get('search') ?? '').toLowerCase();
      return ok(
        route,
        [toOrder(), riceToOrder].filter(
          ({ pack_size: size }) =>
            (ids.length === 0 || ids.includes(size.id)) &&
            size.product.name.toLowerCase().includes(words)
        )
      );
    }
    if (!id && request.method() === 'GET') {
      return route.fulfill({ json: orderPage([state.order, waitingOrder]) });
    }
    if (!id || request.method() === 'PUT') {
      saveOrder(request.postDataJSON());
      return ok(route, detail(), id ? 200 : 201);
    }
    if (step === 'send') state.order = sentOrder({ ...state.order, ...sentFacts() });
    return ok(route, id === waitingOrder.number ? orderDetail(waitingOrder) : detail());
  });

  await page.route(new RegExp(`${PATH}goods-receipts`), (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const [id, step, line] = (url.pathname.split('/goods-receipts/')[1] ?? '').split('/');
    if (!id && request.method() === 'POST') {
      state.receipt ??= receipt({ products: state.lines.length });
      return ok(route, receiptDetail(state.receipt, state.lines), 201);
    }
    if (!id) return route.fulfill({ json: receiptPage() });
    if (id === 'expected') {
      const comes = ['sent', 'partly_received'].includes(state.order.status);
      return route.fulfill({
        json: deliveryPage(
          comes
            ? [expectedDelivery({ products: state.order.products, pieces: state.order.pieces })]
            : []
        )
      });
    }
    state.receipt ??= receipt();
    if (step === 'lines') {
      return state.offline
        ? route.abort('internetdisconnected')
        : ok(route, count(line!, request.postDataJSON()));
    }
    if (step === 'invoice') {
      state.receipt = { ...state.receipt, ...request.postDataJSON() };
      return ok(route, state.receipt);
    }
    if (step === 'finish') {
      const { rest_comes_later: later } = request.postDataJSON() as { rest_comes_later?: boolean };
      const { pieces, refused_pieces, products, invoice_number, invoice_total_paise } =
        state.receipt!;
      state.receipt = finishedReceipt({
        pieces,
        refused_pieces,
        products,
        invoice_number,
        invoice_total_paise,
        rest_comes_later: later ?? null
      });
      state.order = {
        ...state.order,
        status: later ? 'partly_received' : 'closed',
        received_pieces: pieces
      };
    }
    return ok(route, receiptDetail(state.receipt!, state.lines));
  });

  await page.route(`${ADMIN}/inventory/stock/i2/batches`, (route) => ok(route, [overBatch]));
  await page.route(new RegExp(`${PATH}batches`), (route) => {
    const url = new URL(route.request().url());
    if (route.request().method() === 'PATCH') {
      return ok(route, endingBatch(route.request().postDataJSON()));
    }
    if (url.pathname.endsWith('/by-store')) {
      return ok(
        route,
        sampleStores.map(({ id, code, name }) => storeExpiry({ store: { id, code, name } }))
      );
    }
    const lists = { soon: [endingBatch()], take_off: [overBatch], no_date: [undatedBatch] };
    const tab = url.searchParams.get('tab') as keyof typeof lists | 'all';
    return route.fulfill({
      json: batchPage(tab === 'all' ? Object.values(lists).flat() : lists[tab])
    });
  });
  return state;
}

/** What sending changes in an order. */
function sentFacts(): Partial<PurchaseOrder> {
  const { status, sent_at, sent_by_name, sent_to_email, version } = sentOrder();
  return { status, sent_at, sent_by_name, sent_to_email, version };
}
