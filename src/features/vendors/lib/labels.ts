import type {
  SuspendReason,
  VendorEventType,
  VendorLocationStatus,
  VendorPerson,
  VendorStatus
} from '../types';

export const VENDOR_STATUSES = ['active', 'suspended'] as const satisfies readonly VendorStatus[];

export const STATUS_LABELS: Record<VendorStatus, string> = {
  active: 'Active',
  suspended: 'Suspended'
};

export const SUSPEND_REASON_LABELS: Record<SuspendReason, string> = {
  food_safety: 'Food safety',
  licence_expired: 'Licence expired',
  wrong_products: 'Fake or wrong products',
  bad_service: 'Too many cancelled or late orders',
  payment_concern: 'Payment or fraud concern',
  vendor_asked: 'Vendor asked to pause',
  other: 'Other'
};

export const EVENT_LABELS: Record<VendorEventType, string> = {
  edited: 'Edited',
  suspended: 'Suspended',
  reactivated: 'Reactivated',
  location_added: 'Location added',
  location_edited: 'Location edited',
  location_removed: 'Location removed'
};

/** Form field names of the backend, as staff read them in the history. */
export const FIELD_LABELS: Record<string, string> = {
  shop_name: 'shop name',
  sells: 'products they sell',
  contact_phone: 'shop phone',
  contact_email: 'shop email',
  delivery_mode: 'who delivers',
  name: 'name',
  building_street: 'address',
  area: 'area',
  pincode: 'pincode',
  landmark: 'landmark',
  latitude: 'map pin',
  longitude: 'map pin',
  radius_km: 'radius',
  delivery_minutes: 'delivery time',
  opening_hours: 'hours',
  hours: 'hours',
  closures: 'closed days',
  contact_name: 'contact person'
};

export const LOCATION_STATUS_LABELS: Record<VendorLocationStatus, string> = {
  open: 'Open',
  closed: 'Closed',
  setup: 'Setup'
};

export const ROLE_LABELS: Record<VendorPerson['role'], string> = {
  owner: 'Owner',
  manager: 'Manager',
  packer: 'Packer'
};
