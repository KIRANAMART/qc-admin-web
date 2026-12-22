import type { SwitchableVendor, Vendor, VendorListItem } from '../types';

export const fromRow = (row: VendorListItem): SwitchableVendor => ({
  id: row.id,
  name: row.shop_name,
  locations: row.locations.total,
  licenceEndsOn: row.licence_ends_on,
  suspension: row.suspension
});

export const fromVendor = (vendor: Vendor): SwitchableVendor => ({
  id: vendor.id,
  name: vendor.business.shop_name,
  locations: vendor.locations.total,
  licenceEndsOn: vendor.licence_ends_on,
  suspension: vendor.suspension
});
