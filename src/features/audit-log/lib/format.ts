import type { AuditEntry, FieldChange } from '../types';

/** Badge look per kind of action (IAM-W4.1: green created, blue updated, red removed...). */
export type ActionTone = 'created' | 'updated' | 'removed' | 'warning' | 'neutral';

// Last part of the action code -> label shown in the badge. Other modules add theirs here.
const VERBS: Record<string, { label: string; tone: ActionTone }> = {
  created: { label: 'Created', tone: 'created' },
  updated: { label: 'Updated', tone: 'updated' },
  deleted: { label: 'Deleted', tone: 'removed' },
  deactivated: { label: 'Deactivated', tone: 'removed' },
  reactivated: { label: 'Reactivated', tone: 'created' },
  access_changed: { label: 'Role changed', tone: 'updated' },
  invite_resent: { label: 'Invite resent', tone: 'neutral' },
  login: { label: 'Signed in', tone: 'neutral' },
  login_failed: { label: 'Sign-in failed', tone: 'warning' },
  logout: { label: 'Signed out', tone: 'neutral' },
  password_reset: { label: 'Password reset', tone: 'updated' },
  opened: { label: 'Opened', tone: 'created' },
  closed: { label: 'Closed', tone: 'removed' },
  service_area_saved: { label: 'Service area saved', tone: 'updated' },
  hours_saved: { label: 'Hours saved', tone: 'updated' },
  closure_added: { label: 'Closure added', tone: 'created' },
  closure_updated: { label: 'Closure updated', tone: 'updated' },
  closure_removed: { label: 'Closure removed', tone: 'removed' },
  // Catalog masters (KAN-374)
  reordered: { label: 'Order changed', tone: 'updated' },
  // Products and images (KAN-375)
  activated: { label: 'Made active', tone: 'created' },
  hidden: { label: 'Hidden', tone: 'removed' },
  cropped: { label: 'Cropped', tone: 'updated' },
  replaced: { label: 'Replaced', tone: 'updated' },
  // Product requests, imports and exports (KAN-376)
  sent: { label: 'Sent', tone: 'created' },
  withdrawn: { label: 'Withdrawn', tone: 'neutral' },
  started: { label: 'Started', tone: 'updated' },
  stopped: { label: 'Stopped', tone: 'warning' },
  finished: { label: 'Finished', tone: 'created' },
  // Prices (KAN-445)
  cost_changed: { label: 'Buying cost changed', tone: 'updated' },
  // Store stock (KAN-504)
  saved: { label: 'Saved', tone: 'created' },
  sent_for_approval: { label: 'Sent for approval', tone: 'warning' },
  approved_own: { label: 'Approved their own', tone: 'warning' },
  reversed: { label: 'Reversed', tone: 'updated' },
  finished_counting: { label: 'Counting finished', tone: 'updated' },
  cancelled: { label: 'Cancelled', tone: 'removed' },
  reorder_level_changed: { label: 'Reorder level changed', tone: 'updated' },
  stopped_keeping: { label: 'Not kept any more', tone: 'removed' },
  // Buying and receiving goods (KAN-505)
  edited: { label: 'Edited', tone: 'updated' },
  approval_asked: { label: 'Approval asked', tone: 'warning' },
  sent_back: { label: 'Sent back', tone: 'warning' },
  thrown_away: { label: 'Thrown away', tone: 'removed' },
  corrected: { label: 'Corrected', tone: 'updated' },
  // Vendor applications (KAN-318)
  viewed: { label: 'Viewed', tone: 'neutral' },
  document_opened: { label: 'File opened', tone: 'neutral' },
  bank_account_shown: { label: 'Bank account shown', tone: 'neutral' },
  submitted: { label: 'Submitted', tone: 'created' },
  document_marked: { label: 'File marked', tone: 'updated' },
  changes_requested: { label: 'Changes requested', tone: 'warning' },
  approved: { label: 'Approved', tone: 'created' },
  rejected: { label: 'Rejected', tone: 'removed' },
  // Vendors and their locations (KAN-319)
  suspended: { label: 'Suspended', tone: 'removed' },
  owner_invite_resent: { label: 'Owner invite resent', tone: 'neutral' },
  removed: { label: 'Removed', tone: 'removed' },
  switched_on: { label: 'Switched on', tone: 'created' },
  switched_off: { label: 'Switched off', tone: 'removed' },
  exported: { label: 'Exported', tone: 'neutral' },
  archived: { label: 'Archived', tone: 'neutral' }
};

const humanize = (code: string) => {
  const text = code.replace(/[_.-]+/g, ' ').trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export function actionLabel(action: string): { label: string; tone: ActionTone } {
  const verb = action.split('.').pop() ?? action;
  return VERBS[verb] ?? { label: humanize(verb), tone: 'neutral' };
}

/** Backend module keys (qc-backend app/Modules) -> names staff know. */
export const MODULE_LABELS: Record<string, string> = {
  identity: 'IAM',
  catalog: 'Catalog',
  inventory: 'Inventory',
  stores: 'Stores',
  pricing: 'Pricing',
  cart: 'Cart and checkout',
  orders: 'Orders',
  payments: 'Payments',
  delivery: 'Delivery',
  partners: 'Partners',
  notifications: 'Notifications',
  support: 'Support',
  reporting: 'Reports'
};

export const moduleLabel = (key: string) => MODULE_LABELS[key] ?? humanize(key);

/** Action filter choices: exact codes, or a prefix ending in .* (backend IAM-B4). */
export const ACTION_FILTERS: { value: string; label: string }[] = [
  { value: 'auth.*', label: 'All sign-in events' },
  { value: 'auth.login', label: 'Signed in' },
  { value: 'auth.login_failed', label: 'Sign-in failed' },
  { value: 'auth.logout', label: 'Signed out' },
  { value: 'auth.password_reset', label: 'Password reset' },
  { value: 'staff_user.*', label: 'All staff user changes' },
  { value: 'staff_user.created', label: 'Staff user created' },
  { value: 'staff_user.updated', label: 'Staff user updated' },
  { value: 'staff_user.access_changed', label: 'Staff user role changed' },
  { value: 'staff_user.invite_resent', label: 'Staff user invite resent' },
  { value: 'staff_user.deactivated', label: 'Staff user deactivated' },
  { value: 'staff_user.reactivated', label: 'Staff user reactivated' },
  { value: 'role.*', label: 'All role changes' },
  { value: 'role.created', label: 'Role created' },
  { value: 'role.updated', label: 'Role updated' },
  { value: 'role.deleted', label: 'Role deleted' },
  { value: 'city.*', label: 'All city changes' },
  { value: 'city.created', label: 'City created' },
  { value: 'city.updated', label: 'City updated' },
  { value: 'store.*', label: 'All store changes' },
  { value: 'store.created', label: 'Store created' },
  { value: 'store.updated', label: 'Store updated' },
  { value: 'store.opened', label: 'Store opened' },
  { value: 'store.closed', label: 'Store closed' },
  { value: 'product.*', label: 'All product changes' },
  { value: 'product.created', label: 'Product created' },
  { value: 'product.updated', label: 'Product updated' },
  { value: 'product.activated', label: 'Product made active' },
  { value: 'product.hidden', label: 'Product hidden' },
  { value: 'product.deleted', label: 'Product deleted' },
  { value: 'image.*', label: 'All image changes' },
  { value: 'product_request.*', label: 'All product request events' },
  { value: 'product_request.approved', label: 'Product request approved' },
  { value: 'product_request.rejected', label: 'Product request rejected' },
  { value: 'import.*', label: 'All product imports' },
  { value: 'export.*', label: 'All product exports' },
  { value: 'category.*', label: 'All category changes' },
  { value: 'category.created', label: 'Category created' },
  { value: 'category.updated', label: 'Category updated' },
  { value: 'category.reordered', label: 'Category order changed' },
  { value: 'category.deleted', label: 'Category deleted' },
  { value: 'brand.*', label: 'All brand changes' },
  { value: 'attribute.*', label: 'All attribute changes' },
  { value: 'tax_class.*', label: 'All tax class changes' },
  { value: 'price.cost_changed', label: 'Buying cost changed' },
  { value: 'rule.*', label: 'All price rule changes' },
  { value: 'limit.*', label: 'All changes of vendor limits' },
  { value: 'price_file.*', label: 'All price files' },
  { value: 'mrp_request.*', label: 'All MRP request events' },
  { value: 'delivery_fee.*', label: 'All changes of the delivery fee' },
  { value: 'charges.*', label: 'All small cart and handling fee changes' },
  { value: 'cod.*', label: 'All cash on delivery changes' },
  { value: 'commission.*', label: 'All commission changes' },
  { value: 'coupon.*', label: 'All coupon changes' },
  { value: 'coupon.switched_off', label: 'Coupon switched off' },
  { value: 'adjustment.*', label: 'All stock adjustments' },
  { value: 'adjustment.approved_own', label: 'Own stock adjustment approved' },
  { value: 'count.*', label: 'All stock count events' },
  { value: 'count.approved_own', label: 'Own stock count approved' },
  { value: 'stock.reorder_level_changed', label: 'Reorder level changed' },
  { value: 'stock.stopped_keeping', label: 'Product not kept any more' },
  { value: 'supplier.*', label: 'All supplier changes' },
  { value: 'purchase_order.*', label: 'All purchase order events' },
  { value: 'purchase_order.sent', label: 'Purchase order sent' },
  { value: 'purchase_order.cancelled', label: 'Purchase order cancelled' },
  { value: 'receipt.*', label: 'All goods inward events' },
  { value: 'receipt.finished', label: 'Goods inward finished' },
  { value: 'batch.corrected', label: 'Batch corrected' },
  { value: 'vendor_application.*', label: 'All vendor application events' },
  { value: 'vendor_application.approved', label: 'Vendor application approved' },
  { value: 'vendor_application.rejected', label: 'Vendor application rejected' },
  { value: 'vendor_application.changes_requested', label: 'Vendor asked for changes' },
  { value: 'vendor_application.document_opened', label: 'Vendor file opened' },
  { value: 'vendor_application.bank_account_shown', label: 'Application bank account shown' },
  { value: 'vendor.*', label: 'All vendor events' },
  { value: 'vendor.updated', label: 'Vendor updated' },
  { value: 'vendor.suspended', label: 'Vendor suspended' },
  { value: 'vendor.reactivated', label: 'Vendor reactivated' },
  { value: 'vendor.viewed', label: 'Vendor viewed' },
  { value: 'vendor.bank_account_shown', label: 'Vendor bank account shown' },
  { value: 'vendor_location.*', label: 'All vendor location changes' }
];

const SUBJECTS: Record<string, string> = {
  staff_user: 'Staff user',
  role: 'Role',
  staff_session: 'Session',
  audit_log: 'Audit log',
  audit_archive: 'Audit archive',
  city: 'City',
  store: 'Store',
  vendor_application: 'Vendor application',
  vendor: 'Vendor',
  vendor_location: 'Vendor location',
  product: 'Product',
  image: 'Image',
  product_request: 'Product request',
  file_job: 'Import or export',
  category: 'Category',
  brand: 'Brand',
  attribute: 'Attribute',
  tax_class: 'Tax class',
  price_rule: 'Price rule',
  price_limit: 'Limit for vendors',
  price_file: 'Price file',
  mrp_request: 'MRP request',
  fee_config: 'Fees of a place',
  commission_rate: 'Commission rate',
  cod_setting: 'Cash on delivery setting',
  coupon: 'Coupon',
  pack_size: 'Pack size',
  stock_item: 'Stock of a product',
  stock_adjustment: 'Stock adjustment',
  stock_count: 'Stock count',
  supplier: 'Supplier',
  purchase_order: 'Purchase order',
  goods_receipt: 'Goods inward',
  stock_batch: 'Batch'
};

export const subjectLabel = (type: string) => SUBJECTS[type] ?? humanize(type);

/** 01JF8Z...K2QX -> 01JF8Z…K2QX: long ids stay recognisable without filling the column. */
export function shortId(id: string): string {
  return id.length > 14 ? `${id.slice(0, 6)}…${id.slice(-4)}` : id;
}

export const recordLabel = (entry: Pick<AuditEntry, 'subject_type' | 'subject_id'>) =>
  `${subjectLabel(entry.subject_type)} · ${shortId(entry.subject_id)}`;

/**
 * Who did it. No actor = a job, webhook or the scheduler ("System"), except a failed
 * sign-in, where the person is not known (IAM-W4.1).
 */
export function actorLabel(entry: Pick<AuditEntry, 'actor' | 'action'>): {
  name: string;
  sub: string;
} {
  if (entry.actor) return { name: entry.actor.name, sub: entry.actor.email };
  if (entry.action === 'auth.login_failed') return { name: 'Unknown', sub: 'Not signed in' };
  return { name: 'System', sub: 'Jobs, webhooks, scheduler' };
}

const IST = 'Asia/Kolkata';
const short = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: IST
});
const full = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
  timeZone: IST
});

/** "21 Dec, 09:12" in IST (list). */
export const formatWhen = (iso: string) => short.format(new Date(iso));
/** "21 Dec 2026, 09:12:31 IST" (hover title and drawer). */
export const formatWhenFull = (iso: string) => `${full.format(new Date(iso))} IST`;

export const REDACTED = '[redacted]';

const MONEY = /_paise$/;
const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  trailingZeroDisplay: 'stripIfInteger'
});

/** A step of the delivery fee (KAN-442). */
const isFeeStep = (value: object): value is { from_paise: number; fee_paise: number } =>
  'from_paise' in value && 'fee_paise' in value;

/**
 * One before/after value as text. Secrets are never stored, only "changed" (IAM-W4.2). The name of the field
 * tells which numbers are money: 3100 in `handling_fee_paise` is "₹31".
 */
export function formatValue(value: unknown, field = ''): string {
  if (value === null || value === undefined || value === '') return '-';
  if (value === REDACTED) return 'Changed (hidden)';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number' && MONEY.test(field)) return rupees.format(value / 100);
  if (Array.isArray(value))
    return value.length === 0 ? 'None' : value.map((one) => formatValue(one, field)).join(', ');
  if (typeof value === 'object') {
    return isFeeStep(value)
      ? `${rupees.format(value.fee_paise / 100)} from ${rupees.format(value.from_paise / 100)}`
      : JSON.stringify(value);
  }
  return String(value);
}

/** "handling_fee_paise" -> "Handling fee": the value has the currency. */
export const fieldLabel = (field: string) =>
  field === 'slabs' ? 'Steps' : humanize(field.replace(MONEY, ''));

export type ChangeKind = 'created' | 'removed' | 'updated' | 'none';

/** Created = only "after" values, deleted = only "before" values (IAM-W4.2 Changes table). */
export function changeKind(changes: Record<string, FieldChange>): ChangeKind {
  const list = Object.values(changes);
  if (list.length === 0) return 'none';
  if (list.every((c) => c.from === null || c.from === undefined)) return 'created';
  if (list.every((c) => c.to === null || c.to === undefined)) return 'removed';
  return 'updated';
}

/** The backend sends `changes` as an object of {from, to}; anything else is shown as "to". */
export function toChanges(raw: AuditEntry['changes']): Record<string, FieldChange> {
  const out: Record<string, FieldChange> = {};
  for (const [field, value] of Object.entries(raw ?? {})) {
    out[field] =
      value && typeof value === 'object' && 'from' in value && 'to' in value
        ? (value as FieldChange)
        : { from: null, to: value };
  }
  return out;
}

const BROWSERS: [RegExp, string][] = [
  [/Edg\/(\d+)/, 'Edge'],
  [/Firefox\/(\d+)/, 'Firefox'],
  [/Chrome\/(\d+)/, 'Chrome'],
  [/Version\/(\d+).*Safari/, 'Safari']
];
const SYSTEMS: [RegExp, string][] = [
  [/Windows/, 'Windows'],
  [/Android/, 'Android'],
  [/iPhone|iPad/, 'iOS'],
  [/Mac OS X/, 'macOS'],
  [/Linux/, 'Linux']
];

/** "Chrome 131 on Windows" from a user agent string; the raw text stays in the title. */
export function describeUserAgent(ua: string | null): string {
  if (!ua) return '-';
  let browser: string | null = null;
  for (const [re, name] of BROWSERS) {
    const m = re.exec(ua);
    if (m) {
      browser = `${name} ${m[1]}`;
      break;
    }
  }
  const os = SYSTEMS.find(([re]) => re.test(ua))?.[1] ?? null;
  if (browser && os) return `${browser} on ${os}`;
  return browser ?? os ?? ua.slice(0, 40);
}
