import type { components } from '@kiranamart/api-admin';

// Shapes come from the generated /admin/v1 client (KAN-46); never hand-written.
type Schemas = components['schemas'];

/**
 * The generated type calls these fields plain text, but the API sends what stands here (qc-backend
 * PackSizeResource). Take this out once the OpenAPI document says so too.
 */
export type PackSize = Omit<
  Schemas['PackSizeResource'],
  'active' | 'barcode' | 'detail' | 'loose' | 'max_discount_percent' | 'price_rule'
> & {
  active: boolean;
  barcode: string | null;
  detail: string | null;
  loose: boolean;
  max_discount_percent: number | null;
  price_rule: Schemas['PriceRule'] | null;
};

/** The price of one pack size in one store. */
export type StorePrice = Schemas['StorePriceResource'];
export type PriceListItem = Omit<Schemas['StorePriceListItemResource'], 'pack_size'> & {
  pack_size: PackSize;
};
export interface PackSizePrices {
  pack_size: PackSize;
  stores: StorePrice[];
}
export type PriceListStatus = Schemas['PriceListStatus'];
export type SetPriceBody = Schemas['SetPriceRequest'];
/** What many changes at once answer: each works or fails alone. */
export type ChangedPrices = Schemas['ChangedPricesResource'];

export type PriceRuleLine = Schemas['RuleResource'];
export type RuleBody = Schemas['RuleRequest'];
export type RulePreview = Schemas['RulePreviewResource'];
export type RuleTarget = Schemas['RuleTarget'];
export type RuleScope = Schemas['RuleScope'];
export type RuleMethod = Schemas['RuleMethod'];
export type Rounding = Schemas['Rounding'];

/** Numbers that the generated type calls text, like PackSize. */
export type VendorLimit = Omit<Schemas['LimitResource'], 'max_discount_percent' | 'version'> & {
  max_discount_percent: number;
  version: number;
};

export type PriceChange = Schemas['PriceChangeResource'];
export type PriceSource = Schemas['PriceSource'];

export type MrpRequest = Omit<Schemas['MrpRequestResource'], 'pack_size'> & {
  pack_size: PackSize | null;
};
export type MrpRejectReason = Schemas['MrpRejectReason'];
export type MrpRejectBody = Schemas['RejectMrpRequestRequest'];

export type PriceFile = Schemas['PriceFileResource'];
export type PriceFileRow = Schemas['PriceFileRowResource'];

/** Fees, commission and cash on delivery (KAN-446). */
export type PlaceFees = Schemas['PlaceFeesResource'];
export type DeliveryFees = Schemas['DeliveryFeesResource'];
export type ExtraCharges = Schemas['ExtraChargesResource'];
export type FeeChange = Schemas['FeeChangeResource'];
export type FeeKind = Schemas['FeeKind'];
export type CodSetting = Schemas['CodResource'];
export type CodChange = Schemas['CodChangeResource'];
export type DefaultRate = Schemas['DefaultRateResource'];
export type VendorRate = Schemas['VendorRateResource'];
export type RateChange = Schemas['CommissionChangeResource'];

/** What the signed-in admin may do on the commission page (worked out on the server page). */
export interface CommissionAbilities {
  canEdit: boolean;
  /** Needed to find a vendor without a rate of its own. */
  canViewVendors: boolean;
  canViewApplications: boolean;
  canFilterCities: boolean;
}

/** A dark store, as far as prices need it. */
export type PriceStore = Pick<
  Schemas['StoreListItemResource'],
  'id' | 'code' | 'name' | 'city' | 'type'
>;

/** What the signed-in admin may do on the pricing screens (worked out on the server page). */
export interface PricingAbilities {
  canViewPrices: boolean;
  canSetPrices: boolean;
  canViewRules: boolean;
  canCreateRules: boolean;
  canEditRules: boolean;
  canDeleteRules: boolean;
  /** Rules of all stores and the limits for vendors count everywhere. */
  allCities: boolean;
  canViewHistory: boolean;
  /** A new MRP changes the product, so it needs the right to change products in every city. */
  canDecideMrp: boolean;
  canViewCategories: boolean;
  canViewBrands: boolean;
  canViewProducts: boolean;
}

/** Coupons (KAN-447). */
export type Coupon = Schemas['CouponResource'];
export type CouponBody = Schemas['CouponRequest'];
export type CouponUpdate = Schemas['UpdateCouponRequest'];
export type CouponStatus = Schemas['CouponStatus'];
export type CouponTab = Schemas['CouponTab'];
export type CouponChange = Schemas['CouponChangeResource'];
export type CouponValues = Schemas['CouponValuesResource'];
export type CouponUsage = Schemas['CouponUsageResource'];
export type UsageNumbers = Schemas['UsageNumbersResource'];
export type CouponUse = Schemas['CouponUseResource'];
export type CouponUseStatus = Schemas['CouponUseStatus'];

export interface CouponAbilities {
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  /** Only they add and change coupons for all cities. */
  allCities: boolean;
  /** A whole city can be picked; staff of single stores pick stores only. */
  wholeCities: boolean;
  /** Needed to pick a city or store. */
  canViewStores: boolean;
  canOpenOrders: boolean;
}
