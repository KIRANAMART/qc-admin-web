import type { City } from '@/features/cities/types';
import { city } from '@/features/cities/test-utils';
import { circlePoints } from '@/features/maps/lib/area-geometry';
import { fromPlane } from '@/features/maps/lib/local-plane';
import type { MapPoint } from '@/features/maps/types';
import type {
  NeighbourArea,
  SavedArea,
  Store,
  StoreAbilities,
  StoreClosure,
  StoreListItem,
  StoreServiceArea,
  StoreTimings
} from './types';

export const allAbilities: StoreAbilities = {
  canCreate: true,
  canEdit: true,
  canSwitch: true,
  canViewHistory: true,
  canListCities: true,
  allCities: true,
  canViewStore: true,
  canViewTimings: true,
  canEditTimings: true,
  canViewArea: true,
  canEditArea: true
};

export const bengaluru: City = city({
  id: 'blr',
  name: 'Bengaluru',
  state: 'Karnataka',
  code: 'BLR',
  status: 'live',
  latitude: 12.9716,
  longitude: 77.5946
});
export const pune: City = city();

export function store(overrides: Partial<Store> = {}): Store {
  return {
    id: 's1',
    code: 'BLR-01',
    name: 'Indiranagar',
    city: { id: 'blr', name: 'Bengaluru', status: 'live' },
    type: 'company',
    franchise_partner: null,
    building_street: '22, 100 Feet Road',
    area: 'Indiranagar',
    pincode: '560038',
    landmark: null,
    latitude: 12.9719,
    longitude: 77.6412,
    contact_name: 'Rahul Nair',
    contact_phone: '+919800000001',
    contact_email: 'blr01@kiranamart.in',
    contact_masked: false,
    status: 'open',
    setup: { service_area: true, timings: true },
    can_open: false,
    last_open_in_live_city: false,
    recent_status_changes: [
      {
        status: 'open',
        reason: null,
        note: null,
        changed_by: 'Ravi Kumar',
        changed_at: '2026-12-18T00:40:00+00:00'
      }
    ],
    created_by: 'Ravi Kumar',
    version: 3,
    created_at: '2026-11-02T10:00:00+00:00',
    updated_at: '2026-12-17T04:45:00+00:00',
    ...overrides
  };
}

export const closedChange = {
  status: 'closed',
  reason: 'power_or_equipment',
  note: 'Transformer down',
  changed_by: 'Ravi Kumar',
  changed_at: '2026-12-20T13:10:00+00:00'
} as const;

export const closedStore = (overrides: Partial<Store> = {}) =>
  store({
    status: 'closed',
    can_open: true,
    recent_status_changes: [closedChange, ...store().recent_status_changes],
    ...overrides
  });

export const setupStore = (overrides: Partial<Store> = {}) =>
  store({
    status: 'setup',
    setup: { service_area: false, timings: false },
    recent_status_changes: [],
    ...overrides
  });

export function storeRow(overrides: Partial<StoreListItem> = {}): StoreListItem {
  return {
    id: 's1',
    code: 'BLR-01',
    name: 'Indiranagar',
    city: { id: 'blr', name: 'Bengaluru' },
    type: 'company',
    status: 'open',
    setup: { service_area: true, timings: true },
    closed: null,
    area: 'Indiranagar',
    pincode: '560038',
    contact_phone: '+91 98••• ••001',
    updated_at: '2026-12-17T04:45:00+00:00',
    ...overrides
  };
}

export const storePage = (stores: StoreListItem[], total = stores.length) => ({
  data: stores,
  meta: {
    total,
    current_page: 1,
    last_page: 1,
    status_counts: {
      open: stores.filter((s) => s.status === 'open').length,
      closed: stores.filter((s) => s.status === 'closed').length,
      setup: stores.filter((s) => s.status === 'setup').length
    }
  }
});

export function timings(now: Partial<NonNullable<StoreTimings['now']>> = {}): StoreTimings {
  return {
    store: { id: 's1', code: 'BLR-01', name: 'Indiranagar', status: 'open' },
    hours: {
      days: [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
        weekday,
        mode: 'hours',
        opens_at: '06:00',
        closes_at: '00:00'
      })),
      updated_by: 'Ravi Kumar',
      updated_at: '2026-12-01T10:00:00+00:00',
      version: 1
    },
    closures: [],
    now: {
      within_hours: true,
      taking_orders: true,
      closes_at: '2026-12-22T18:30:00+00:00',
      opens_at: null,
      closure_name: null,
      ...now
    }
  };
}

export const storePin = { latitude: 12.9719, longitude: 77.6412 };

/** A corner in kilometres east and north of the store. */
const corner = (x: number, y: number) => fromPlane(storePin, [x * 1000, y * 1000]);

export const savedRadius = (km = 3.2): SavedArea => ({
  mode: 'radius',
  radius_km: km,
  points: circlePoints(storePin, km),
  area_km2: 32.1,
  store_moved: false,
  updated_by: 'Ravi Kumar',
  updated_at: '2026-11-02T10:00:00+00:00',
  version: 4
});

/** A square of 4 x 4 km around the store. */
export const savedShape = (): SavedArea => ({
  ...savedRadius(),
  mode: 'shape',
  radius_km: null,
  points: [corner(-2, -2), corner(2, -2), corner(2, 2), corner(-2, 2)],
  area_km2: 16
});

export const neighbour = (points: MapPoint[]): NeighbourArea => ({
  store_id: 's2',
  code: 'BLR-02',
  name: 'Koramangala',
  status: 'open',
  latitude: points[0]!.latitude,
  longitude: points[0]!.longitude,
  points
});

/** Koramangala lies 6 km to the east and reaches to 2.5 km from the store. */
export const koramangala = () => neighbour(circlePoints(corner(6, 0), 3.5));

export const serviceArea = (
  area: SavedArea | null = savedRadius(),
  neighbours: NeighbourArea[] = [],
  status: StoreServiceArea['store']['status'] = 'open'
): StoreServiceArea => ({
  store: { id: 's1', code: 'BLR-01', name: 'Indiranagar', status, ...storePin },
  area,
  neighbours
});

export const closure = (overrides: Partial<StoreClosure> = {}): StoreClosure => ({
  id: 'c1',
  name: 'Republic Day',
  starts_on: '2027-01-26',
  ends_on: '2027-01-26',
  version: 1,
  ...overrides
});
