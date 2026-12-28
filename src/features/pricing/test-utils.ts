import type {
  MrpRequest,
  PackSize,
  PriceChange,
  PriceFile,
  PriceFileRow,
  PriceListItem,
  PriceRuleLine,
  PriceStore,
  PricingAbilities,
  RulePreview,
  StorePrice,
  VendorLimit
} from './types';

export const mayAll: PricingAbilities = {
  canViewPrices: true,
  canSetPrices: true,
  canViewRules: true,
  canCreateRules: true,
  canEditRules: true,
  canDeleteRules: true,
  allCities: true,
  canViewHistory: true,
  canDecideMrp: true,
  canViewCategories: true,
  canViewBrands: true,
  canViewProducts: true
};

export const mayLook: PricingAbilities = {
  ...mayAll,
  canSetPrices: false,
  canCreateRules: false,
  canEditRules: false,
  canDeleteRules: false,
  allCities: false,
  canDecideMrp: false
};

const blr = { id: 'blr', name: 'Bengaluru' };
const store = (id: string, code: string, name: string, city = blr): PriceStore =>
  ({ id, code, name, city, type: 'company' }) as PriceStore;

export const indiranagar = store('s1', 'BLR-01', 'Indiranagar');
export const whitefield = store('s2', 'BLR-02', 'Whitefield');
export const dwarka = store('s3', 'DEL-01', 'Dwarka', { id: 'del', name: 'Delhi' });
export const sampleStores = [indiranagar, whitefield, dwarka];

export const packSize = (overrides: Partial<PackSize> = {}): PackSize => ({
  id: 'p1',
  sku: 'PR-000233-2',
  barcode: '8901063010000',
  label: '250 g',
  detail: null,
  active: true,
  loose: false,
  image: null,
  mrp_paise: 3500,
  price_rule: 'up_to_mrp',
  max_discount_percent: null,
  product: { id: 'pr1', number: 'PR-000233', name: 'Marie Gold', brand: 'Britannia' },
  ...overrides
});

const placeOf = ({ id, code, name, city }: PriceStore) => ({ id, code, name, city: city.name });

export const storePrice = (
  overrides: Partial<StorePrice> = {},
  at: PriceStore = indiranagar
): StorePrice => ({
  store: placeOf(at),
  price_paise: 3300,
  set_by: 'rule',
  by_rule: { price_paise: 3300, rule_id: 'r1', rule_name: 'Snacks, all stores' },
  cost_paise: 2800,
  below_cost: false,
  percent_off: 5,
  lowest_price_paise: null,
  old_mrp_paise: null,
  price_since: '2026-12-10T03:30:00+00:00',
  changed_at: '2026-12-10T03:30:00+00:00',
  changed_by_name: null,
  version: 4,
  ...overrides
});

export const priceItem = (
  overrides: Partial<PriceListItem> = {},
  size: Partial<PackSize> = {}
): PriceListItem => ({ ...storePrice(), pack_size: packSize(size), ...overrides });

export const priceList = (data: PriceListItem[], counts = {}) => ({
  data,
  meta: {
    total: data.length,
    current_page: 1,
    last_page: 1,
    per_page: 20,
    status_counts: { all: data.length, no_price: 0, hand: 0, below_cost: 0, ...counts }
  }
});

export const priceRule = (overrides: Partial<PriceRuleLine> = {}): PriceRuleLine => ({
  id: 'r1',
  name: 'Milk, Bengaluru',
  applies_to: 'category',
  target_id: 'milk',
  target_name: 'Milk',
  scope_type: 'city',
  scope_id: 'blr',
  scope_name: 'Bengaluru',
  method: 'markup',
  percent: 12.5,
  rounding: 'nearest',
  active: true,
  prices: 312,
  progress: null,
  can_change: true,
  changed_by_name: 'Ravi Kumar',
  changed_at: '2026-12-20T06:12:00+00:00',
  version: 3,
  ...overrides
});

export const rulePreview = (overrides: Partial<RulePreview> = {}): RulePreview => ({
  prices: 320,
  go_up: 100,
  go_down: 200,
  first_prices: 12,
  set_by_hand: 6,
  below_cost: 0,
  without_cost: 0,
  without_rule: 0,
  followed_by: [],
  examples: [
    {
      product: 'Toned Milk, 500 ml',
      store: 'Indiranagar, BLR-01',
      old_price_paise: 2800,
      new_price_paise: 2700,
      mrp_paise: 2900
    }
  ],
  ...overrides
});

export const vendorLimit = (overrides: Partial<VendorLimit> = {}): VendorLimit => ({
  id: 'l0',
  category_id: null,
  category_name: 'All categories',
  max_discount_percent: 60,
  changed_at: '2026-12-01T10:00:00+00:00',
  changed_by_name: 'Sana Qureshi',
  version: 1,
  ...overrides
});

export const priceChange = (overrides: Partial<PriceChange> = {}): PriceChange => ({
  id: 'c1',
  changed_at: '2026-12-20T06:12:00+00:00',
  changed_by_name: 'Ravi Kumar',
  source: 'hand',
  rule_id: null,
  rule_name: null,
  price_file_id: null,
  note: null,
  old_price_paise: 3300,
  new_price_paise: 3200,
  mrp_paise: 3500,
  pack_size_id: 'p1',
  listing_id: null,
  location_id: null,
  product: 'Marie Gold, 250 g',
  product_id: 'pr1',
  sku: 'PR-000233-2',
  store: { id: 's1', code: 'BLR-01', name: 'Indiranagar' },
  vendor: null,
  ...overrides
});

export const historyPage = (data: PriceChange[], meta = {}) => ({
  data,
  meta: { lowest_30_days_paise: null, next_cursor: null, prev_cursor: null, ...meta }
});

export const fileCounts = (overrides: Partial<NonNullable<PriceFile['counts']>> = {}) => ({
  change: 431,
  up: 163,
  down: 268,
  first: 0,
  unchanged: 58,
  left_out: 23,
  left_out_lines: 23,
  look_again: 9,
  saved: 0,
  ...overrides
});

export const priceFile = (overrides: Partial<PriceFile> = {}): PriceFile => ({
  id: 'f18',
  number: 'PF-000018',
  file_name: 'prices-bengaluru.csv',
  status: 'checked',
  rows: 512,
  counts: fileCounts(),
  problem: null,
  has_file: true,
  has_error_file: true,
  created_by_name: 'Sana Qureshi',
  created_at: new Date().toISOString(),
  checked_at: new Date().toISOString(),
  started_at: null,
  finished_at: null,
  ...overrides
});

export const fileRow = (overrides: Partial<PriceFileRow> = {}): PriceFileRow => ({
  line: 14,
  store_code: 'BLR-01',
  sku: 'PR-000120-1',
  product: 'Tur Dal, 500 g',
  status: 'checked',
  written: '84.00',
  old_price_paise: 8600,
  new_price_paise: 8400,
  to_rule: false,
  cost_paise: null,
  look_again: null,
  problem_column: null,
  problem: null,
  ...overrides
});

export const mrpRequest = (overrides: Partial<MrpRequest> = {}): MrpRequest => ({
  id: 'm1',
  number: 'MR-000031',
  status: 'waiting',
  old_mrp_paise: 3500,
  mrp_paise: 3700,
  photo_url: 'https://storage.example.test/pack.jpg',
  message: null,
  reject_reason: null,
  sent_at: '2026-12-20T06:12:00+00:00',
  sent_by_name: 'Kavya Shetty',
  decided_at: null,
  decided_by_name: null,
  also_asked_by: [],
  vendor: { id: 'v1', name: 'Sri Lakshmi Stores', number: 'VN-000012' },
  pack_size: packSize(),
  ...overrides
});
