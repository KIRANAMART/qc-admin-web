import type {
  AddressProofType,
  ApplicationStatus,
  BusinessType,
  ChangeItem,
  ChangeReason,
  DeliveryMode,
  DocumentMark,
  DocumentType,
  ProductGroup,
  RejectReason,
  ReviewStatus
} from '../types';

export const REVIEW_STATUSES = [
  'submitted',
  'changes_requested',
  'approved',
  'rejected'
] as const satisfies readonly ReviewStatus[];

export const DELIVERY_MODES = [
  'dark_store_stock',
  'own_delivery',
  'company_delivery'
] as const satisfies readonly DeliveryMode[];

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  changes_requested: 'Changes requested',
  approved: 'Approved',
  rejected: 'Rejected'
};

export const DELIVERY_LABELS: Record<DeliveryMode, string> = {
  dark_store_stock: 'Dark store stock',
  own_delivery: 'Own delivery',
  company_delivery: 'Company delivery'
};

export const DELIVERY_MEANS: Record<DeliveryMode, string> = {
  dark_store_stock: 'The vendor keeps stock in our dark store and we deliver it',
  own_delivery: "The vendor's own riders deliver from the shop",
  company_delivery: 'Our riders pick up at the shop'
};

export const DOCUMENT_LABELS: Record<DocumentType, string> = {
  gst_certificate: 'GST certificate',
  pan_card: 'PAN card',
  fssai_licence: 'FSSAI licence',
  bank_proof: 'Bank proof',
  address_proof: 'Address proof',
  drug_licence: 'Drug licence'
};

export const MARK_LABELS: Record<DocumentMark, string> = {
  to_check: 'To check',
  ok: 'OK',
  needs_change: 'Needs change'
};

export const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
  proprietorship: 'Proprietorship',
  partnership: 'Partnership',
  llp: 'LLP',
  private_limited: 'Private limited company',
  other: 'Other'
};

export const PRODUCT_LABELS: Record<ProductGroup, string> = {
  grocery: 'Grocery',
  fruits_vegetables: 'Fruits and vegetables',
  dairy: 'Dairy',
  frozen: 'Frozen',
  basic_medicines: 'Basic medicines'
};

export const ADDRESS_PROOF_LABELS: Record<AddressProofType, string> = {
  electricity_bill: 'Electricity bill',
  rent_agreement: 'Rent agreement'
};

/** Everything staff can ask the vendor to change: the files, then the other typed details. */
export const CHANGE_ITEM_LABELS: Record<ChangeItem, string> = {
  ...DOCUMENT_LABELS,
  shop_name: 'Shop name',
  legal_name: 'Legal name',
  business_type: 'Business type',
  city: 'City',
  shop_address: 'Shop address',
  sells: 'What they sell',
  delivery_mode: 'Who delivers',
  owner_name: 'Owner name',
  owner_email: 'Owner email'
};

export const CHANGE_REASON_LABELS: Record<ChangeReason, string> = {
  unreadable: 'Unreadable',
  expired: 'Expired',
  details_do_not_match: 'Details do not match',
  wrong_document: 'Wrong document',
  other: 'Other'
};

export const REJECT_REASON_LABELS: Record<RejectReason, string> = {
  fake_document: 'Fake or altered document',
  not_eligible: 'Not eligible to sell',
  duplicate_application: 'Duplicate application',
  city_not_planned: 'City not planned',
  vendor_withdrew: 'Vendor withdrew',
  other: 'Other'
};

/** { value: label } as options of a select. */
export const toOptions = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));
