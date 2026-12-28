import type {
  Coupon,
  CouponAbilities,
  CouponChange,
  CouponUsage,
  CouponUse,
  CouponValues,
  UsageNumbers
} from '../types';

/** The day of all samples: 28 December 2026, 12:00 in India. Tests set their clock to it. */
export const NOW = new Date('2026-12-28T06:30:00Z');

export const mayAllCoupons: CouponAbilities = {
  canCreate: true,
  canEdit: true,
  canDelete: true,
  allCities: true,
  wholeCities: true,
  canViewStores: true,
  canOpenOrders: true
};

const BENGALURU = { id: 'blr', name: 'Bengaluru', code: 'BLR' };
const DELHI = { id: 'del', name: 'Delhi', code: 'DEL' };
const start = (day: string, time = '00:00') => `${day}T${time}:00+05:30`;
const end = (day: string, time = '23:59') => `${day}T${time}:59+05:30`;

export const coupon = (overrides: Partial<Coupon> = {}): Coupon => ({
  id: 'c-save50',
  code: 'SAVE50',
  type: 'flat',
  amount_paise: 5_000,
  percent: null,
  max_discount_paise: null,
  min_order_paise: 29_900,
  starts_at: start('2026-12-15'),
  ends_at: end('2027-01-15'),
  total_limit: 5_000,
  per_customer_limit: 3,
  scope_type: 'all',
  places: [],
  is_listed: true,
  staff_note: null,
  status: 'live',
  used_count: 1_284,
  offer_locked: true,
  can_change: true,
  discount_given_paise: 6_420_000,
  changed_by_name: 'Ravi Kumar',
  changed_at: '2026-12-22T06:10:00Z',
  version: 4,
  ...overrides
});

export const fresh20 = coupon({
  id: 'c-fresh20',
  code: 'FRESH20',
  type: 'percent',
  amount_paise: null,
  percent: 20,
  max_discount_paise: 10_000,
  min_order_paise: 19_900,
  starts_at: start('2026-12-20'),
  ends_at: end('2027-01-05'),
  total_limit: 1_000,
  per_customer_limit: 1,
  scope_type: 'city',
  places: [BENGALURU],
  used_count: 412,
  discount_given_paise: 2_431_000,
  version: 2
});

export const sorry75 = coupon({
  id: 'c-sorry75',
  code: 'SORRY75',
  amount_paise: 7_500,
  min_order_paise: 14_900,
  starts_at: start('2026-12-01'),
  ends_at: end('2027-03-31'),
  total_limit: null,
  is_listed: false,
  used_count: 23
});

export const newYear100 = coupon({
  id: 'c-newyear100',
  code: 'NEWYEAR100',
  amount_paise: 10_000,
  min_order_paise: 59_900,
  starts_at: start('2026-12-31', '18:00'),
  ends_at: end('2027-01-01'),
  total_limit: 2_000,
  per_customer_limit: 1,
  status: 'starts_later',
  used_count: 0,
  offer_locked: false,
  discount_given_paise: 0,
  version: 1
});

export const delhi40 = coupon({
  id: 'c-delhi40',
  code: 'DELHI40',
  amount_paise: 4_000,
  min_order_paise: 24_900,
  starts_at: start('2026-12-10'),
  ends_at: end('2026-12-31'),
  total_limit: 500,
  scope_type: 'city',
  places: [DELHI],
  status: 'used_up',
  used_count: 500,
  discount_given_paise: 2_000_000
});

export const rain20 = coupon({
  id: 'c-rain20',
  code: 'RAIN20',
  amount_paise: 2_000,
  min_order_paise: 19_900,
  starts_at: start('2026-12-05'),
  ends_at: end('2026-12-31'),
  total_limit: 500,
  scope_type: 'city',
  places: [BENGALURU, DELHI],
  status: 'switched_off',
  used_count: 61,
  discount_given_paise: 122_000
});

export const diwali25 = coupon({
  id: 'c-diwali25',
  code: 'DIWALI25',
  type: 'percent',
  amount_paise: null,
  percent: 25,
  max_discount_paise: 15_000,
  starts_at: start('2026-11-01'),
  ends_at: end('2026-11-12'),
  total_limit: 3_000,
  status: 'ended',
  used_count: 2_716
});

export const sampleCoupons = () => [
  fresh20,
  coupon(),
  sorry75,
  newYear100,
  delhi40,
  rain20,
  diwali25
];

const TAB = (status: Coupon['status']) =>
  status === 'live' || status === 'starts_later' ? status : 'finished';

/** What GET /pricing/coupons answers for one tab. */
export function couponPage(all: Coupon[], tab = 'live') {
  const data = tab === 'all' ? all : all.filter(({ status }) => TAB(status) === tab);
  const countOf = (name: string) => all.filter(({ status }) => TAB(status) === name).length;
  return {
    data,
    meta: {
      total: data.length,
      current_page: 1,
      last_page: 1,
      per_page: 20,
      status_counts: {
        live: countOf('live'),
        starts_later: countOf('starts_later'),
        finished: countOf('finished'),
        all: all.length
      }
    }
  };
}

export const couponValues = (overrides: Partial<CouponValues> = {}): CouponValues => {
  const { code, type, amount_paise, percent, max_discount_paise, min_order_paise } = coupon();
  return {
    code,
    type,
    amount_paise,
    percent,
    max_discount_paise,
    min_order_paise,
    starts_at: start('2026-12-15'),
    ends_at: end('2027-01-15'),
    total_limit: 5_000,
    per_customer_limit: 3,
    scope_type: 'all',
    places: [],
    is_listed: true,
    staff_note: null,
    switched_off: false,
    ...overrides
  };
};

export const couponChange = (overrides: Partial<CouponChange> = {}): CouponChange => ({
  id: 'h1',
  action: 'changed',
  before: couponValues({ total_limit: 1_000 }),
  after: couponValues(),
  changed_fields: ['total_limit'],
  note: 'Going better than planned',
  changed_by_name: 'Ravi Kumar',
  changed_at: '2026-12-22T06:10:00Z',
  ...overrides
});

export const sampleChanges = () => [
  couponChange(),
  couponChange({
    id: 'h0',
    action: 'added',
    before: null,
    changed_fields: [],
    note: null,
    changed_by_name: 'Sana Qureshi',
    changed_at: '2026-12-14T10:35:00Z'
  })
];

export const usageNumbers = (overrides: Partial<UsageNumbers> = {}): UsageNumbers => ({
  orders: 1_284,
  discount_paise: 6_420_000,
  item_total_paise: 52_130_400,
  average_item_total_paise: 40_600,
  given_back: 38,
  ...overrides
});

export const noUsage = usageNumbers({
  orders: 0,
  discount_paise: 0,
  item_total_paise: 0,
  average_item_total_paise: null,
  given_back: 0
});

const freshUsage = usageNumbers({
  orders: 412,
  discount_paise: 2_431_000,
  item_total_paise: 14_337_600,
  average_item_total_paise: 34_800,
  given_back: 12
});

export const usageReport = (
  coupons: CouponUsage[] = [
    { coupon: coupon(), usage: usageNumbers() },
    { coupon: fresh20, usage: freshUsage }
  ]
) => ({
  data: {
    total:
      coupons.length === 0
        ? noUsage
        : usageNumbers({
            orders: 1_696,
            discount_paise: 8_851_000,
            item_total_paise: 66_468_000,
            given_back: 50
          }),
    coupons
  }
});

export const couponUse = (overrides: Partial<CouponUse> = {}): CouponUse => ({
  order_id: 'o1',
  order_number: 'KM-2612-004812',
  placed_at: '2026-12-27T15:44:00Z',
  customer_id: 'cu1',
  customer_name: 'Neha G.',
  customer_phone: '98••••••41',
  store_code: 'BLR-01',
  store_name: 'Indiranagar',
  city_name: 'Bengaluru',
  item_total_paise: 41_200,
  discount_paise: 5_000,
  status: 'counted',
  ...overrides
});

export const sampleUses = () => [
  couponUse(),
  couponUse({
    order_id: 'o2',
    order_number: 'KM-2612-004733',
    placed_at: '2026-12-27T13:35:00Z',
    customer_name: null,
    customer_phone: '99••••••62',
    store_code: 'DEL-01',
    store_name: 'Dwarka',
    city_name: 'Delhi',
    item_total_paise: 31_850,
    status: 'given_back'
  })
];

export const usesPage = (data: CouponUse[], usage: UsageNumbers, total = data.length) => ({
  data,
  meta: { total, current_page: 1, last_page: 1, per_page: 20, usage }
});
