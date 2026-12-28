import type { PriceStore } from '@/features/pricing/types';
import { indiranagar } from '@/features/pricing/test-utils';
import type {
  Adjustment,
  AdjustmentDetail,
  CountLine,
  CountSize,
  InventoryAbilities,
  LowStockLine,
  Movement,
  StockBatch,
  StockCount,
  StockItem,
  StockItemDetail,
  StockPackSize
} from './types';

export const mayAllStock: InventoryAbilities = {
  canViewStock: true,
  canEditStock: true,
  canViewAdjustments: true,
  canAdjust: true,
  canApproveAdjustments: true,
  canViewCounts: true,
  canStartCounts: true,
  canCount: true,
  canApproveCounts: true,
  isSuperAdmin: false,
  canViewMovements: true,
  canViewBatches: true,
  canViewLowStock: true,
  canOrder: true,
  canOpenOrders: true,
  canOpenReceipts: true,
  wholeCities: true,
  canViewCategories: true,
  canViewBrands: true
};

const placeOf = ({ id, code, name }: PriceStore) => ({ id, code, name });

export const stockSize = (overrides: Partial<StockPackSize> = {}): StockPackSize => ({
  id: 'p1',
  sku: 'PR-000233-2',
  barcode: '8901063010000',
  label: '250 g',
  detail: null,
  active: true,
  image: null,
  product: { id: 'pr1', number: 'PR-000233', name: 'Marie Gold', brand: 'Britannia' },
  ...overrides
});

export const riceSize = stockSize({
  id: 'p2',
  sku: 'PR-000316-1',
  barcode: '8901000000316',
  label: '5 kg',
  product: { id: 'pr2', number: 'PR-000316', name: 'Basmati Rice', brand: 'Daawat' }
});
export const onionSize = stockSize({
  id: 'p3',
  sku: 'PR-000010-1',
  barcode: null,
  label: '1 kg',
  product: { id: 'pr3', number: 'PR-000010', name: 'Onion', brand: null }
});

/** 46 on hand, 4 reserved, reorder at 20. */
export const stockItem = (
  overrides: Partial<StockItem> = {},
  at: PriceStore = indiranagar
): StockItem => ({
  id: 'i1',
  on_hand: 46,
  reserved: 4,
  available: 42,
  status: 'in_stock',
  reorder_level: 20,
  level_version: 3,
  kept: true,
  stock_changed_at: '2026-12-28T04:42:00+00:00',
  store: placeOf(at),
  pack_size: stockSize(),
  ...overrides
});

export const rice = stockItem({
  id: 'i2',
  on_hand: 9,
  reserved: 0,
  available: 9,
  status: 'low',
  reorder_level: 10,
  pack_size: riceSize
});
export const onion = stockItem({
  id: 'i3',
  on_hand: 12,
  reserved: 12,
  available: 0,
  status: 'out',
  reorder_level: 25,
  pack_size: onionSize
});
export const sampleStock = [stockItem(), rice, onion];

export const stockPage = (data: StockItem[] = sampleStock, counts = {}) => ({
  data,
  meta: {
    total: data.length,
    current_page: 1,
    last_page: 1,
    per_page: 20,
    status_counts: { all: data.length, low: 1, out: 1, no_level: 2, ...counts }
  }
});

/** A piece costs ₹28; above ₹2,000 somebody has to approve. */
export const stockDetail = (overrides: Partial<StockItemDetail> = {}): StockItemDetail => ({
  stock_item: stockItem(),
  piece_value_paise: 2800,
  value_basis: 'cost',
  approval_above_paise: 200_000,
  ...overrides
});

export const stockBatch = (overrides: Partial<StockBatch> = {}): StockBatch => ({
  id: 'b1',
  batch_number: 'B2411-07',
  pieces: 9,
  blocked: 0,
  expires_on: '2027-01-15',
  sell_until: '2027-01-05',
  days_left: 8,
  received_on: '2026-11-24',
  supplier_name: 'Metro Wholesale',
  cost_paise: 2800,
  mrp_paise: 3500,
  value_paise: 25_200,
  version: 1,
  stock_item: stockItem(),
  ...overrides
});

export const adjustment = (overrides: Partial<Adjustment> = {}): Adjustment => ({
  id: 'a1',
  number: 'AD-000214',
  stock_item: stockItem(),
  reason: 'damaged',
  quantity: -3,
  note: 'Torn packs',
  status: 'saved',
  value_paise: 8400,
  value_basis: 'cost',
  batch_id: null,
  created_at: '2026-12-28T05:12:00+00:00',
  created_by_id: 'u2',
  created_by_name: 'Asha Menon',
  decided_at: null,
  decided_by_name: null,
  decision_note: null,
  reversed_at: null,
  reversed_by_name: null,
  ...overrides
});

export const waitingAdjustment = adjustment({
  id: 'a2',
  number: 'AD-000215',
  stock_item: rice,
  quantity: -5,
  note: null,
  status: 'waiting',
  value_paise: 310_000
});

export const adjustmentDetail = (
  one: Adjustment = waitingAdjustment,
  overrides: Partial<AdjustmentDetail> = {}
): AdjustmentDetail => ({
  adjustment: one,
  is_yours: false,
  on_hand_after: one.status === 'waiting' ? one.stock_item.on_hand + one.quantity : null,
  same_reason: { days: 30, adjustments: 4, pieces: 11, value_paise: 61_200 },
  ...overrides
});

export const adjustmentPage = (data: Adjustment[] = [waitingAdjustment, adjustment()]) => ({
  data,
  meta: {
    total: data.length,
    current_page: 1,
    last_page: 1,
    per_page: 20,
    status_counts: { all: 12, waiting: 1 }
  }
});

export const movement = (overrides: Partial<Movement> = {}): Movement => ({
  id: 'm1',
  type: 'damage',
  quantity: -3,
  balance_after: 46,
  stock_item_id: 'i1',
  pack_size_id: 'p1',
  product_id: 'pr1',
  product: 'Britannia Marie Gold, 250 g',
  sku: 'PR-000233-2',
  store: placeOf(indiranagar),
  reference: { type: 'adjustment', id: 'a1', number: 'AD-000214' },
  note: 'Torn packs',
  actor_id: 'u2',
  actor_name: 'Asha Menon',
  approved_by_name: null,
  batch_id: 'b1',
  batch_number: 'B2411-07',
  created_at: '2026-12-28T05:12:00+00:00',
  ...overrides
});

export const sampleMovements = [
  movement(),
  movement({
    id: 'm2',
    type: 'sale',
    quantity: -2,
    balance_after: 49,
    reference: { type: 'order', id: 'o1', number: 'KM-104233' },
    note: null,
    actor_id: 'u3',
    actor_name: 'Rahul Nair',
    created_at: '2026-12-28T04:40:00+00:00'
  }),
  movement({
    id: 'm3',
    type: 'receive',
    quantity: 24,
    balance_after: 51,
    reference: { type: 'receipt', id: 'g1', number: 'GRN-000081' },
    note: null,
    created_at: '2026-12-27T03:30:00+00:00'
  }),
  movement({
    id: 'm4',
    type: 'count',
    quantity: 2,
    balance_after: 27,
    reference: { type: 'count', id: 'c0', number: 'SC-000012' },
    note: null,
    approved_by_name: 'Ravi Kumar',
    created_at: '2026-12-26T03:30:00+00:00'
  })
];

export const movementPage = (data: Movement[] = sampleMovements, next: string | null = null) => ({
  data,
  meta: { per_page: 50, next_cursor: next, prev_cursor: null, path: '' }
});

export const stockCount = (overrides: Partial<StockCount> = {}): StockCount => ({
  id: 'c1',
  number: 'SC-000015',
  title: 'Snacks and biscuits',
  scope: 'categories',
  status: 'counting',
  store: placeOf(indiranagar),
  products: 4,
  counted: 2,
  differences: null,
  is_quiet: false,
  counted_by_you: false,
  created_at: '2026-12-28T03:40:00+00:00',
  created_by_name: 'Asha Menon',
  last_counted_at: '2026-12-28T04:01:00+00:00',
  submitted_at: null,
  decided_at: null,
  decided_by_name: null,
  decision_note: null,
  again_of: null,
  counted_again_in: null,
  ...overrides
});

export const reviewCount = (overrides: Partial<StockCount> = {}) =>
  stockCount({
    status: 'to_review',
    counted: 4,
    submitted_at: '2026-12-28T04:01:00+00:00',
    differences: {
      products: 3,
      missing_pieces: 33,
      missing_paise: 75_900,
      extra_pieces: 2,
      extra_paise: 8200,
      without_value: 0
    },
    ...overrides
  });

export const countPage = (
  data: StockCount[] = [
    reviewCount(),
    stockCount({
      id: 'c2',
      number: 'SC-000016',
      title: 'Dairy, bread and eggs',
      products: 64,
      counted: 18,
      created_by_name: 'Rahul Nair'
    }),
    stockCount({
      id: 'c3',
      number: 'SC-000011',
      title: 'Basic medicines',
      products: 22,
      counted: 3,
      status: 'cancelled'
    })
  ]
) => ({ data, meta: { total: data.length, current_page: 1, last_page: 1, per_page: 20 } });

const SIZES: [id: string, name: string, brand: string | null, label: string][] = [
  ['l1', 'Cream Cookies', null, '120 g'],
  ['l2', 'Rusk', null, '300 g'],
  ['l3', 'Salted Peanuts', null, '200 g'],
  ['l4', 'Marie Gold', 'Britannia', '250 g']
];

/** Four products; the first two are counted. Nobody sees the expected number yet. */
export const countLines = (): CountLine[] =>
  SIZES.map(([id, name, brand, label], i) => ({
    id,
    pack_size: stockSize({
      id: `p-${id}`,
      sku: `PR-00090${i}-1`,
      barcode: `890100000020${i}`,
      label,
      product: { id: `pr-${id}`, number: `PR-00090${i}`, name, brand }
    }),
    counted: i < 2 ? [5, 15][i]! : null,
    counted_at: i < 2 ? '2026-12-28T03:44:00+00:00' : null,
    counted_by_name: i < 2 ? 'Asha Menon' : null,
    expected: null,
    difference: null,
    difference_paise: null,
    is_large: null,
    is_blocked: false,
    reserved: null,
    recount: false
  }));

/** The same after counting: 30 short, 3 short, 2 extra, one as expected. */
export const reviewLines = (): CountLine[] => {
  const numbers = [
    { counted: 5, expected: 35, difference: -30, difference_paise: -67_500, is_large: true },
    { counted: 15, expected: 18, difference: -3, difference_paise: -8400, is_large: false },
    { counted: 24, expected: 22, difference: 2, difference_paise: 8200, is_large: false },
    { counted: 43, expected: 43, difference: 0, difference_paise: 0, is_large: false }
  ];
  return countLines().map((line, i) => ({ ...line, ...numbers[i], reserved: 1 }));
};

export const countSize = (overrides: Partial<CountSize> = {}): CountSize => ({
  products: 42,
  minutes: 21,
  overlap: null,
  open_counts: 1,
  max_open_counts: 5,
  ...overrides
});

export const lowStockLine = (
  item: StockItem = onion,
  overrides: Partial<LowStockLine> = {}
): LowStockLine => ({
  stock_item: item,
  status: item.available <= 0 ? 'out' : 'low',
  on_order: 0,
  suggested_order: 50,
  ...overrides
});

export const lowStockPage = (
  data: LowStockLine[] = [lowStockLine(), lowStockLine(rice, { suggested_order: 11 })],
  counts = {},
  withoutLevel = 2
) => ({
  data,
  meta: {
    total: data.length,
    current_page: 1,
    last_page: 1,
    per_page: 20,
    status_counts: { all: data.length, out: 1, low: 1, enough_ordered: 0, ...counts },
    without_level: withoutLevel
  }
});
