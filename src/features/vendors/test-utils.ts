import type {
  Vendor,
  VendorAbilities,
  VendorEvent,
  VendorListItem,
  VendorLocation,
  VendorPerson
} from './types';

const DAY_MS = 24 * 3600 * 1000;
/** "2027-01-15": a calendar day from today. */
export const inDays = (days: number) =>
  new Date(Date.now() + days * DAY_MS).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

export const allAbilities: VendorAbilities = {
  canEdit: true,
  canSwitch: true,
  canViewApplications: true,
  canViewLocations: true,
  canViewHistory: true,
  canViewCommission: true,
  canFilterCities: true
};

export const vendorEvent = (overrides: Partial<VendorEvent> = {}): VendorEvent => ({
  id: 'e1',
  type: 'edited',
  changed_fields: ['contact_phone'],
  location_name: null,
  reason: null,
  note: null,
  by_name: 'Sana Qureshi',
  by_vendor: false,
  happened_at: '2026-12-15T06:50:00Z',
  ...overrides
});

export const suspension = vendorEvent({
  id: 'e2',
  type: 'suspended',
  changed_fields: [],
  reason: 'food_safety',
  by_name: 'Ravi Kumar',
  happened_at: '2026-12-22T06:10:00Z'
});

/** An active shop with a signed-in owner and three locations. */
export function vendor(overrides: Partial<Vendor> = {}): Vendor {
  return {
    id: 'v1',
    number: 'VN-000012',
    status: 'active',
    suspension: null,
    open_orders: 0,
    attention: null,
    licence_ends_on: '2028-06-30',
    private_masked: false,
    business: {
      shop_name: 'Jayanagar Fresh',
      legal_name: 'Shetty Fresh Foods LLP',
      type: 'llp',
      city: { id: 'blr', name: 'Bengaluru', state: 'Karnataka' },
      building_street: '18, 11th Main Road',
      area: 'Jayanagar',
      pincode: '560011',
      sells: ['grocery', 'dairy'],
      delivery_mode: 'own_delivery',
      gstin: '29PQRSX5678K1Z2',
      pan: 'PQRSX5678K',
      fssai_number: '11225999000456',
      fssai_valid_until: '2028-06-30',
      drug_licence_number: null,
      drug_licence_valid_until: null
    },
    owner: {
      name: 'Kavya Shetty',
      phone: '+919800000210',
      email: 'kavya@example.test',
      status: 'active',
      invite_expired: false,
      invited_at: '2026-11-04T09:32:00Z',
      last_login_at: '2026-12-22T02:42:00Z'
    },
    contact: { phone: '+918000000012', email: 'hello@example.test' },
    bank_account: {
      name: 'Shetty Fresh Foods LLP',
      account_number: '•••••• 7788',
      ifsc: 'TEST0000000'
    },
    setup: { owner_signed_in: true, location_ready: true },
    locations: { total: 3, open: 1 },
    application: { id: 'a1', number: 'VA-000058' },
    approved_by_name: 'Ravi Kumar',
    approved_at: '2026-11-04T09:32:00Z',
    history: [vendorEvent()],
    version: 4,
    created_at: '2026-11-04T09:32:00Z',
    updated_at: '2026-12-15T06:50:00Z',
    ...overrides
  };
}

export const suspendedVendor = (overrides: Partial<Vendor> = {}) =>
  vendor({
    status: 'suspended',
    suspension,
    attention: 'suspended',
    history: [suspension, vendorEvent()],
    ...overrides
  });

/** Just approved: the owner never signed in and there is no location. */
export const newVendor = (overrides: Partial<Vendor> = {}) =>
  vendor({
    owner: {
      ...vendor().owner!,
      name: 'Lakshmi Rao',
      status: 'invited',
      invite_expired: true,
      invited_at: '2026-12-18T05:00:00Z',
      last_login_at: null
    },
    setup: { owner_signed_in: false, location_ready: false },
    locations: { total: 0, open: 0 },
    history: [],
    ...overrides
  });

export const vendorRow = (overrides: Partial<VendorListItem> = {}): VendorListItem => ({
  id: 'v1',
  number: 'VN-000012',
  shop_name: 'Jayanagar Fresh',
  city: { id: 'blr', name: 'Bengaluru' },
  delivery_mode: 'own_delivery',
  status: 'active',
  locations: { total: 3, open: 3 },
  attention: null,
  licence_ends_on: '2028-06-30',
  suspension: null,
  joined_at: '2026-11-04T09:32:00Z',
  ...overrides
});

export const suspendedRow = (overrides: Partial<VendorListItem> = {}) =>
  vendorRow({ status: 'suspended', attention: 'suspended', suspension, ...overrides });

export const vendorPage = (rows: VendorListItem[], total = rows.length) => ({
  data: rows,
  meta: { current_page: 1, per_page: 20, last_page: Math.max(1, Math.ceil(total / 20)), total }
});

export const vendorLocation = (overrides: Partial<VendorLocation> = {}): VendorLocation => ({
  id: 'l1',
  name: 'Jayanagar 4th Block',
  building_street: '18, 11th Main Road',
  area: 'Jayanagar',
  pincode: '560011',
  landmark: 'Opposite the park',
  latitude: 12.9255,
  longitude: 77.5836,
  status: 'open',
  radius_km: 3,
  delivery_minutes: 45,
  hours: [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
    weekday,
    mode: 'hours',
    opens_at: weekday === 7 ? '08:00' : '07:00',
    closes_at: weekday === 7 ? '14:00' : '22:00'
  })),
  closures: [{ name: 'Republic Day', starts_on: '2027-01-26', ends_on: '2027-01-26' }],
  now: { within_hours: true, opens_at: null, closure_name: null },
  contact: { name: 'Imran Khan', phone: '+91 97••• ••554' },
  created_by_name: 'Kavya Shetty',
  created_at: '2026-11-05T06:00:00Z',
  updated_at: '2026-12-01T06:00:00Z',
  ...overrides
});

export const threeLocations: VendorLocation[] = [
  vendorLocation(),
  vendorLocation({
    id: 'l2',
    name: 'JP Nagar',
    building_street: '7, 24th Main Road',
    area: 'JP Nagar',
    pincode: '560078',
    latitude: 12.9063,
    longitude: 77.5857,
    status: 'closed',
    radius_km: 2.5,
    delivery_minutes: 40
  }),
  vendorLocation({
    id: 'l3',
    name: 'Banashankari',
    building_street: '112, Outer Ring Road',
    area: 'Banashankari',
    pincode: '560070',
    status: 'setup',
    radius_km: null,
    delivery_minutes: null,
    hours: null,
    closures: [],
    now: null
  })
];

export const vendorPerson = (overrides: Partial<VendorPerson> = {}): VendorPerson => ({
  id: 'p1',
  name: 'Kavya Shetty',
  role: 'owner',
  phone: '+91 98••• ••210',
  status: 'active',
  invite_expired: false,
  last_login_at: '2026-12-22T02:42:00Z',
  ...overrides
});

export const fourPeople: VendorPerson[] = [
  vendorPerson(),
  vendorPerson({ id: 'p2', name: 'Imran Khan', role: 'manager', phone: '+91 97••• ••554' }),
  vendorPerson({ id: 'p3', name: 'Deepa N', role: 'packer', phone: '+91 90••• ••318' }),
  vendorPerson({
    id: 'p4',
    name: 'Suresh B',
    role: 'packer',
    phone: '+91 90••• ••777',
    status: 'inactive'
  })
];
