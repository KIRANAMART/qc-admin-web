import { indiranagar } from '@/features/pricing/test-utils';
import { moveDay, sellUntil } from './shared/lib/sell-until';
import { onionSize, riceSize, stockBatch, stockItem, stockSize } from './test-utils';
import type {
  BuyingAbilities,
  ExpectedDelivery,
  GoodsReceipt,
  GoodsReceiptDetail,
  GoodsReceiptLine,
  ProductToOrder,
  PurchaseOrder,
  PurchaseOrderDetail,
  PurchaseOrderLine,
  StockBatch,
  StoreExpiry,
  Supplier,
  SupplierDetail
} from './types';

/** Samples of KAN-505. Days that the screens compare with today are given in days from today. */
export const inDays = (days: number) =>
  moveDay(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()), days);

export const mayBuyAll: BuyingAbilities = {
  canViewSuppliers: true,
  canAddSuppliers: true,
  canEditSuppliers: true,
  canDeleteSuppliers: true,
  allCities: true,
  canViewOrders: true,
  canCreateOrders: true,
  canEditOrders: true,
  canDeleteOrders: true,
  canApproveOrders: true,
  canViewReceipts: true,
  canReceive: true,
  canViewBatches: true,
  canCorrectBatches: true,
  canTakeOff: true,
  canSetPrices: true,
  canViewMovements: true,
  canViewLowStock: true
};

const place = { id: indiranagar.id, code: indiranagar.code, name: indiranagar.name };

const pageOf = <Row, Extra extends object>(data: Row[], extra: Extra) => ({
  data,
  meta: { total: data.length, current_page: 1, last_page: 1, per_page: 20, ...extra }
});

export const supplier = (overrides: Partial<Supplier> = {}): Supplier => ({
  id: 'sup1',
  number: 'SUP-0012',
  name: 'Nandi Distributors',
  legal_name: 'Nandi Distributors Private Limited',
  gstin: '29AAKFM4821C1ZD',
  sells: ['food', 'other'],
  fssai: { number: '11225334000418', until: inDays(400), state: 'valid' },
  drug_licence: null,
  contact_name: 'Suresh Gowda',
  phone: '+919845000102',
  email: 'orders@nandi.example',
  address: '14, 3rd Cross, Yeshwanthpur',
  city_name: 'Bengaluru',
  pincode: '560022',
  payment_days: 15,
  lead_days: 2,
  min_order_paise: 200_000,
  cities: [{ id: indiranagar.city.id, name: indiranagar.city.name }],
  active: true,
  open_orders: 1,
  bought_paise: 1_842_000,
  version: 3,
  updated_by_name: 'Asha Menon',
  updated_at: '2026-12-20T05:00:00+00:00',
  ...overrides
});

export const pharma = supplier({
  id: 'sup2',
  number: 'SUP-0015',
  name: 'Sanjeevani Pharma',
  gstin: '29ABCFS1946K1ZS',
  sells: ['medicines'],
  fssai: null,
  drug_licence: { number: 'KA-B12-118822', until: inDays(-4), state: 'ended' },
  open_orders: 0,
  bought_paise: 0
});

export const supplierPage = (data: Supplier[] = [supplier(), pharma]) => pageOf(data, {});

export const supplierDetail = (one: Supplier = supplier()): SupplierDetail => ({
  supplier: one,
  came_in_percent: 96,
  late_deliveries: 1,
  last_products: [
    {
      pack_size_id: 'p1',
      product: 'Britannia Marie Gold, 250 g',
      sku: 'PR-000233-2',
      price_paise: 2700,
      price_before_paise: 2600,
      bought_on: '2026-12-12'
    }
  ]
});

export const toOrder = (overrides: Partial<ProductToOrder> = {}): ProductToOrder => ({
  pack_size: stockSize(),
  mrp_paise: 3500,
  gst_rate: 5,
  available: 6,
  reorder_level: 20,
  on_order: 0,
  suggested_pieces: 34,
  price_paise: 2700,
  last_bought: null,
  supplier_sells_it: true,
  ...overrides
});

export const riceToOrder = toOrder({
  pack_size: riceSize,
  mrp_paise: 64_900,
  available: 9,
  reorder_level: 10,
  suggested_pieces: 11,
  price_paise: 48_000
});

export const orderLine = (overrides: Partial<PurchaseOrderLine> = {}): PurchaseOrderLine => ({
  id: 'ol1',
  pack_size_id: 'p1',
  pack_size: stockSize(),
  product_name: 'Britannia Marie Gold, 250 g',
  sku: 'PR-000233-2',
  hsn_code: '1905',
  pieces: 20,
  received_pieces: 0,
  price_paise: 2700,
  gst_rate: 5,
  goods_paise: 54_000,
  gst_paise: 2700,
  last_price: null,
  price_is_unusual: false,
  ...overrides
});

export const riceOrderLine = orderLine({
  id: 'ol2',
  pack_size_id: 'p2',
  pack_size: riceSize,
  product_name: 'Daawat Basmati Rice, 5 kg',
  sku: 'PR-000316-1',
  hsn_code: '1006',
  pieces: 10,
  price_paise: 48_000,
  goods_paise: 480_000,
  gst_paise: 24_000
});

/** 20 × ₹27 and 10 × ₹480 with 5% GST: ₹5,607. */
export const purchaseOrder = (overrides: Partial<PurchaseOrder> = {}): PurchaseOrder => ({
  id: 'po1',
  number: 'PO-000046',
  supplier: {
    id: 'sup1',
    number: 'SUP-0012',
    name: 'Nandi Distributors',
    email: 'orders@nandi.example',
    active: true
  },
  store: place,
  status: 'draft',
  to_approve: false,
  late: false,
  expected_on: inDays(2),
  note: null,
  products: 2,
  pieces: 30,
  received_pieces: 0,
  goods_paise: 534_000,
  gst_paise: 26_700,
  total_paise: 560_700,
  approval_asked_at: null,
  approval_asked_by_name: null,
  sent_back_reason: null,
  approved_by_name: null,
  sent_at: null,
  sent_by_name: null,
  sent_to_email: null,
  ended_at: null,
  ended_by_name: null,
  end_reason: null,
  created_by_name: 'Asha Menon',
  created_at: '2026-12-27T05:00:00+00:00',
  version: 1,
  ...overrides
});

export const sentOrder = (overrides: Partial<PurchaseOrder> = {}) =>
  purchaseOrder({
    status: 'sent',
    sent_at: '2026-12-27T06:00:00+00:00',
    sent_by_name: 'Asha Menon',
    sent_to_email: 'orders@nandi.example',
    version: 2,
    ...overrides
  });

/** Above ₹25,000 with GST: somebody has to approve. */
export const waitingOrder = purchaseOrder({
  id: 'po2',
  number: 'PO-000047',
  to_approve: true,
  approval_asked_at: '2026-12-28T04:00:00+00:00',
  approval_asked_by_name: 'Asha Menon',
  goods_paise: 3_000_000,
  gst_paise: 150_000,
  total_paise: 3_150_000
});

export const orderPage = (data: PurchaseOrder[] = [purchaseOrder(), waitingOrder], counts = {}) =>
  pageOf(data, {
    counts: {
      open: data.length,
      to_approve: 1,
      late: 0,
      closed: 12,
      all: data.length + 12,
      ...counts
    }
  });

export const orderDetail = (
  order: PurchaseOrder = purchaseOrder(),
  overrides: Partial<PurchaseOrderDetail> = {}
): PurchaseOrderDetail => ({
  order,
  lines: [orderLine(), riceOrderLine],
  history: [
    { type: 'created', note: null, actor_name: 'Asha Menon', at: '2026-12-27T05:00:00+00:00' }
  ],
  receipts: [],
  below_minimum: false,
  can_send: true,
  approval_above_paise: 2_500_000,
  ...overrides
});

export const expectedDelivery = (overrides: Partial<ExpectedDelivery> = {}): ExpectedDelivery => ({
  purchase_order_id: 'po1',
  number: 'PO-000046',
  status: 'sent',
  supplier: { id: 'sup1', name: 'Nandi Distributors', phone: '+919845000102' },
  store: place,
  expected_on: inDays(0),
  late: false,
  products: 2,
  pieces: 30,
  receipt: null,
  ...overrides
});

export const deliveryPage = (data: ExpectedDelivery[] = [expectedDelivery()]) => pageOf(data, {});

export const receipt = (overrides: Partial<GoodsReceipt> = {}): GoodsReceipt => ({
  id: 'g1',
  number: 'GR-000037',
  status: 'counting',
  purchase_order: { id: 'po1', number: 'PO-000046' },
  supplier: { id: 'sup1', name: 'Nandi Distributors' },
  store: place,
  products: 2,
  counted_products: 0,
  pieces: 0,
  refused_pieces: 0,
  invoice_number: null,
  invoice_date: null,
  invoice_total_paise: null,
  value_paise: null,
  invoice_difference_paise: null,
  rest_comes_later: null,
  started_by_name: 'Rahul Nair',
  started_at: '2026-12-28T04:30:00+00:00',
  ended_by_name: null,
  ended_at: null,
  ...overrides
});

export const receiptPage = (data: GoodsReceipt[] = [finishedReceipt()]) => pageOf(data, {});

/** Biscuits: 20 ordered, 22 may stay (10% more), good for 180 days. */
export const receiptLine = (overrides: Partial<GoodsReceiptLine> = {}): GoodsReceiptLine => ({
  id: 'gl1',
  pack_size: stockSize(),
  product_name: 'Britannia Marie Gold, 250 g',
  expected: 20,
  may_keep: 22,
  mrp_paise: 3500,
  needs_batch_number: false,
  needs_date: true,
  shelf_life_days: 180,
  came: null,
  refused: 0,
  refuse_reason: null,
  batches: [],
  counted_by_name: null,
  counted_at: null,
  ...overrides
});

export const riceReceiptLine = receiptLine({
  id: 'gl2',
  pack_size: riceSize,
  product_name: 'Daawat Basmati Rice, 5 kg',
  expected: 10,
  may_keep: 11,
  mrp_paise: 64_900,
  shelf_life_days: 365
});

export const countedLine = (
  line: GoodsReceiptLine,
  came = line.expected,
  overrides: Partial<GoodsReceiptLine> = {}
): GoodsReceiptLine => ({
  ...line,
  came,
  batches: [
    {
      pieces: came,
      batch_number: 'B2612-01',
      expires_on: inDays(150),
      sell_until: sellUntil(inDays(150), line.shelf_life_days),
      mrp_paise: line.mrp_paise,
      mrp_is_higher: false
    }
  ],
  counted_by_name: 'Rahul Nair',
  counted_at: '2026-12-28T04:40:00+00:00',
  ...overrides
});

export const receiptDetail = (
  one: GoodsReceipt = receipt(),
  lines: GoodsReceiptLine[] = [receiptLine(), riceReceiptLine]
): GoodsReceiptDetail => ({ receipt: one, lines });

export function finishedReceipt(overrides: Partial<GoodsReceipt> = {}): GoodsReceipt {
  return receipt({
    status: 'finished',
    counted_products: 2,
    pieces: 28,
    invoice_number: 'ND/26-27/4418',
    invoice_date: inDays(0),
    invoice_total_paise: 550_000,
    value_paise: 555_030,
    invoice_difference_paise: -5030,
    rest_comes_later: true,
    ended_by_name: 'Rahul Nair',
    ended_at: '2026-12-28T05:00:00+00:00',
    ...overrides
  });
}

/** Biscuits that can be sold for five more days. */
export const endingBatch = (overrides: Partial<StockBatch> = {}) =>
  stockBatch({ expires_on: inDays(50), sell_until: inDays(5), days_left: 5, ...overrides });

export const overBatch = endingBatch({
  id: 'b2',
  batch_number: 'B2409-11',
  pieces: 5,
  blocked: 5,
  expires_on: inDays(20),
  sell_until: inDays(-2),
  days_left: -2,
  value_paise: 24_000,
  stock_item: stockItem({ id: 'i2', pack_size: riceSize })
});

export const undatedBatch = endingBatch({
  id: 'b3',
  batch_number: null,
  expires_on: null,
  sell_until: null,
  days_left: null,
  pieces: 12,
  supplier_name: null,
  stock_item: stockItem({ id: 'i3', pack_size: onionSize })
});

const sum = (batches: number, pieces: number, value: number) => ({
  batches,
  pieces,
  value_paise: value
});

export const batchPage = (data: StockBatch[] = [endingBatch()]) =>
  pageOf(data, {
    tabs: {
      soon: sum(1, 9, 25_200),
      take_off: sum(1, 5, 24_000),
      no_date: sum(1, 12, 30_000),
      all: sum(6, 140, 640_000)
    }
  });

export const storeExpiry = (overrides: Partial<StoreExpiry> = {}): StoreExpiry => ({
  store: place,
  soon: sum(1, 9, 25_200),
  take_off: sum(1, 5, 24_000),
  no_date: sum(1, 12, 30_000),
  ...overrides
});
