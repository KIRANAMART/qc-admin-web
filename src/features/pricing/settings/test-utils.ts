import type {
  CodChange,
  CodSetting,
  CommissionAbilities,
  DefaultRate,
  DeliveryFees,
  ExtraCharges,
  FeeChange,
  PlaceFees,
  RateChange,
  VendorRate
} from '../types';

export const deliveryFees = (
  steps: [from: number, fee: number][] = [
    [0, 25],
    [99, 15]
  ],
  free: number | null = 199
): DeliveryFees => ({
  slabs: steps.map(([from, fee]) => ({ from_paise: from * 100, fee_paise: fee * 100 })),
  free_from_paise: free === null ? null : free * 100
});

export const extraCharges = (overrides: Partial<ExtraCharges> = {}): ExtraCharges => ({
  small_cart_on: true,
  small_cart_below_paise: 9_900,
  small_cart_fee_paise: 2_000,
  handling_on: true,
  handling_fee_paise: 500,
  ...overrides
});

const bengaluruDelivery = deliveryFees(
  [
    [0, 30],
    [99, 20]
  ],
  249
);
const saved = {
  own: false,
  from_scope_type: 'all' as const,
  version: 0,
  changed_by_name: 'Anil Mehta',
  changed_at: '2026-12-12T10:35:00Z',
  without_own: null
};

const all: PlaceFees = {
  scope_type: 'all',
  scope_id: null,
  name: null,
  code: null,
  city_id: null,
  may_edit: true,
  gst_percent: 18,
  delivery: { ...saved, own: true, version: 3, fees: deliveryFees() },
  charges: { ...saved, own: true, version: 2, fees: extraCharges() }
};
/** Follows the default. */
const place = (overrides: Partial<PlaceFees>): PlaceFees => ({
  ...all,
  delivery: { ...all.delivery, own: false, version: 0 },
  charges: { ...all.charges, own: false, version: 0 },
  ...overrides
});

/** All cities; Bengaluru with an own delivery fee and two stores, one with its own; Delhi. */
export const samplePlaces = (): PlaceFees[] => [
  all,
  place({
    scope_type: 'city',
    scope_id: 'blr',
    name: 'Bengaluru',
    code: 'BLR',
    city_id: 'blr',
    delivery: {
      ...saved,
      own: true,
      from_scope_type: 'city',
      version: 4,
      fees: bengaluruDelivery,
      without_own: deliveryFees()
    }
  }),
  place({
    scope_type: 'store',
    scope_id: 's1',
    name: 'Indiranagar',
    code: 'BLR-01',
    city_id: 'blr',
    delivery: { ...saved, from_scope_type: 'city', fees: bengaluruDelivery }
  }),
  place({
    scope_type: 'store',
    scope_id: 's4',
    name: 'HSR Layout',
    code: 'BLR-04',
    city_id: 'blr',
    delivery: {
      ...saved,
      own: true,
      from_scope_type: 'store',
      version: 1,
      fees: deliveryFees([[0, 20]], 149),
      without_own: bengaluruDelivery
    }
  }),
  place({ scope_type: 'city', scope_id: 'del', name: 'Delhi', code: 'DEL', city_id: 'del' })
];

export const feeChange = (overrides: Partial<FeeChange> = {}): FeeChange => ({
  id: 'f1',
  changed_at: '2026-12-22T06:10:00Z',
  changed_by_name: 'Ravi Kumar',
  action: 'changed',
  scope_type: 'city',
  scope_id: 'blr',
  place_name: 'Bengaluru',
  place_code: 'BLR',
  note: 'Higher rider cost',
  delivery_before: deliveryFees(),
  delivery_after: deliveryFees(undefined, 249),
  charges_before: null,
  charges_after: null,
  ...overrides
});

export const codSetting = (overrides: Partial<CodSetting> = {}): CodSetting => ({
  city_id: null,
  city_name: null,
  city_live: null,
  stores: null,
  own: true,
  enabled: true,
  max_order_paise: 200_000,
  version: 1,
  changed_by_name: null,
  changed_at: '2026-12-01T02:30:00Z',
  may_edit: true,
  may_switch_off: true,
  ...overrides
});

export const sampleCod = (): CodSetting[] => [
  codSetting(),
  codSetting({
    city_id: 'blr',
    city_name: 'Bengaluru',
    city_live: true,
    stores: 5,
    max_order_paise: 300_000,
    version: 2,
    changed_by_name: 'Ravi Kumar',
    changed_at: '2026-12-20T12:00:00Z'
  }),
  codSetting({
    city_id: 'del',
    city_name: 'Delhi',
    city_live: true,
    stores: 1,
    own: false,
    version: 0
  }),
  codSetting({
    city_id: 'pnq',
    city_name: 'Pune',
    city_live: false,
    stores: 0,
    enabled: false,
    version: 1,
    changed_at: '2026-12-18T06:30:00Z'
  })
];

export const codChange = (overrides: Partial<CodChange> = {}): CodChange => ({
  id: 'k1',
  changed_at: '2026-12-20T12:00:00Z',
  changed_by_name: 'Ravi Kumar',
  action: 'changed',
  city_id: 'blr',
  city_name: 'Bengaluru',
  note: null,
  before: { enabled: true, max_order_paise: 200_000 },
  after: { enabled: true, max_order_paise: 300_000 },
  ...overrides
});

export const defaultRate = (overrides: Partial<DefaultRate> = {}): DefaultRate => ({
  percent: 12,
  gst_percent: 18,
  vendors: 31,
  vendors_on_default: 28,
  version: 2,
  changed_by_name: 'Anil Mehta',
  changed_at: '2026-12-12T10:40:00Z',
  ...overrides
});

export const vendorRate = (overrides: Partial<VendorRate> = {}): VendorRate => ({
  vendor_id: 'v12',
  vendor_number: 'VN-000012',
  vendor_name: 'Sri Lakshmi Stores',
  city_id: 'blr',
  city_name: 'Bengaluru',
  active: true,
  own: true,
  percent: 8,
  default_percent: 12,
  version: 3,
  changed_by_name: 'Ravi Kumar',
  changed_at: '2026-12-20T04:45:00Z',
  ...overrides
});

export const sampleRates = (): VendorRate[] => [
  vendorRate(),
  vendorRate({
    vendor_id: 'v22',
    vendor_number: 'VN-000022',
    vendor_name: 'Metro Fresh Foods',
    city_id: 'del',
    city_name: 'Delhi',
    active: false,
    percent: 14.5
  })
];

export const rateChange = (overrides: Partial<RateChange> = {}): RateChange => ({
  id: 'c1',
  changed_at: '2026-12-20T04:45:00Z',
  changed_by_name: 'Ravi Kumar',
  action: 'changed',
  vendor_id: 'v12',
  vendor_number: 'VN-000012',
  vendor_name: 'Sri Lakshmi Stores',
  note: 'Agreed for the first 6 months',
  old_percent: 12,
  new_percent: 8,
  ...overrides
});

export const mayCommission: CommissionAbilities = {
  canEdit: true,
  canViewVendors: true,
  canViewApplications: true,
  canFilterCities: true
};

/** Every change on one page. */
export const changes = <Line>(data: Line[]) => ({
  data,
  meta: { next_cursor: null, prev_cursor: null }
});

export const versionConflict = {
  status: 409,
  body: {
    status: 409,
    code: 'SETTING_VERSION_CONFLICT',
    detail: 'Someone else changed this.',
    changed_by: 'Ravi Kumar'
  }
};
