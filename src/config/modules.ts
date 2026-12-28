// Admin module registry (KAN-57). One source of truth for the 16 modules and their
// sub-modules from doc 13: the sidebar, Cmd+K, breadcrumbs and route guards all read it.
//
// Route rule: doc 13 route with the `/dashboard` prefix, plural kebab-case nouns,
// `[id]` for a record (e.g. /dashboard/orders/[id]/refund). Exceptions: M01.1 lives at
// /dashboard/overview (/dashboard redirects there) and M16.1 Login at /login.
//
// Permission rule: `<module key>.<entry key>`, e.g. `orders.list`, `orders.cancel`.
// Pages need it to be opened; actions/panels need it for the button (checked by the
// screen that offers it). Until M11 (backend RBAC) the roles come from lib/rbac/roles.mock.ts.

import type { Icons } from '@/components/icons';

export type Release = 'R1' | 'R1-lite' | 'R2';

/** page = sidebar link; detail = record page (has [id]); action = button/panel inside a page; public = outside the admin shell */
export type EntryKind = 'page' | 'detail' | 'action' | 'public';

export interface ModuleEntry {
  /** Sub-module code from doc 13, e.g. M02.1 */
  code: string;
  key: string;
  title: string;
  kind: EntryKind;
  release: Release;
  /** URL pattern; absent for actions */
  path?: string;
  /** `<module key>.<entry key>` */
  permission: string;
}

export interface AdminModule {
  code: string;
  key: string;
  /** Short sidebar name; doc 13 has the long name (e.g. M08 Payments and Finance) */
  title: string;
  icon: keyof typeof Icons;
  entries: ModuleEntry[];
}

type EntryInput = [
  code: string,
  key: string,
  title: string,
  kind: EntryKind,
  release: Release,
  path?: string
];

function mod(
  code: string,
  key: string,
  title: string,
  icon: keyof typeof Icons,
  entries: EntryInput[]
): AdminModule {
  return {
    code,
    key,
    title,
    icon,
    entries: entries.map(([entryCode, entryKey, entryTitle, kind, release, path]) => ({
      code: entryCode,
      key: entryKey,
      title: entryTitle,
      kind,
      release,
      path,
      permission: `${key}.${entryKey}`
    }))
  };
}

export const adminModules: AdminModule[] = [
  mod('M01', 'dashboard', 'Dashboard', 'dashboard', [
    ['M01.1', 'overview', 'Overview', 'page', 'R1', '/dashboard/overview'],
    ['M01.2', 'live-orders', 'Live Orders Board', 'page', 'R1', '/dashboard/live/orders'],
    ['M01.3', 'store-health', 'Store Health', 'page', 'R1-lite', '/dashboard/live/stores'],
    ['M01.4', 'city-map', 'City Map View', 'page', 'R2', '/dashboard/live/map'],
    ['M01.5', 'alerts', 'Alerts Center', 'page', 'R2', '/dashboard/live/alerts']
  ]),
  mod('M02', 'orders', 'Orders', 'orders', [
    ['M02.1', 'list', 'All Orders', 'page', 'R1', '/dashboard/orders'],
    ['M02.2', 'detail', 'Order Detail', 'detail', 'R1', '/dashboard/orders/[id]'],
    ['M02.3', 'status-update', 'Update Status', 'action', 'R1'],
    ['M02.4', 'cancel', 'Cancel Order', 'action', 'R1'],
    ['M02.5', 'refund', 'Refund', 'detail', 'R1', '/dashboard/orders/[id]/refund'],
    ['M02.6', 'missing-items', 'Missing Item Handling', 'action', 'R1-lite'],
    ['M02.7', 'vendor-orders', 'Vendor Orders', 'page', 'R1', '/dashboard/orders/vendor'],
    ['M02.8', 'returns', 'Returns and RTO', 'page', 'R1-lite', '/dashboard/orders/returns'],
    ['M02.9', 'delayed', 'Delayed and SLA Breach', 'page', 'R2', '/dashboard/orders/delayed'],
    ['M02.10', 'audit', 'Order Audit Trail', 'detail', 'R1', '/dashboard/orders/[id]/audit'],
    ['M02.11', 'bulk', 'Bulk Actions and Export', 'action', 'R1-lite']
  ]),
  mod('M03', 'customers', 'Customers', 'customers', [
    ['M03.1', 'list', 'All Customers', 'page', 'R1', '/dashboard/customers'],
    ['M03.2', 'profile', 'Customer 360 Profile', 'detail', 'R1', '/dashboard/customers/[id]'],
    ['M03.3', 'block', 'Block and Fraud Flags', 'action', 'R1'],
    ['M03.4', 'wallet', 'Refund Wallet', 'detail', 'R1-lite', '/dashboard/customers/[id]/wallet'],
    [
      'M03.5',
      'programs',
      'Loyalty, Referral, Membership',
      'page',
      'R2',
      '/dashboard/customers/programs'
    ]
  ]),
  mod('M04', 'catalog', 'Catalog', 'product', [
    ['M04.1', 'products', 'Products', 'page', 'R1', '/dashboard/catalog/products'],
    ['M04.2', 'categories', 'Categories', 'page', 'R1', '/dashboard/catalog/categories'],
    ['M04.3', 'brands', 'Brands', 'page', 'R1', '/dashboard/catalog/brands'],
    [
      'M04.4',
      'attributes',
      'Attributes and Variants',
      'page',
      'R1',
      '/dashboard/catalog/attributes'
    ],
    ['M04.5', 'tax', 'Tax and HSN', 'page', 'R1', '/dashboard/catalog/tax'],
    ['M04.6', 'approvals', 'Approval Queue', 'page', 'R1', '/dashboard/catalog/approvals'],
    [
      'M04.7',
      'brand-submissions',
      'Brand Submissions',
      'page',
      'R2',
      '/dashboard/catalog/brand-submissions'
    ],
    ['M04.8', 'import', 'Bulk Import and Export', 'page', 'R1', '/dashboard/catalog/import'],
    ['M04.9', 'media', 'Media Library', 'page', 'R1-lite', '/dashboard/catalog/media'],
    [
      'M04.10',
      'collections',
      'Collections and Tags',
      'page',
      'R2',
      '/dashboard/catalog/collections'
    ]
  ]),
  mod('M05', 'inventory', 'Inventory', 'inventory', [
    ['M05.1', 'overview', 'Stock Overview', 'page', 'R1', '/dashboard/inventory'],
    ['M05.2', 'inward', 'Stock Inward (GRN)', 'page', 'R1', '/dashboard/inventory/inward'],
    ['M05.3', 'batches', 'Batches and Expiry', 'page', 'R1', '/dashboard/inventory/batches'],
    ['M05.4', 'adjustments', 'Stock Adjustment', 'page', 'R1', '/dashboard/inventory/adjustments'],
    ['M05.5', 'ledger', 'Movement Ledger', 'page', 'R1', '/dashboard/inventory/ledger'],
    ['M05.6', 'alerts', 'Low Stock Alerts', 'page', 'R1-lite', '/dashboard/inventory/alerts'],
    ['M05.7', 'transfers', 'Stock Transfer', 'page', 'R2', '/dashboard/inventory/transfers'],
    ['M05.8', 'audits', 'Stock Counts', 'page', 'R1', '/dashboard/inventory/audits'],
    [
      'M05.9',
      'purchase-orders',
      'Purchase Orders',
      'page',
      'R2',
      '/dashboard/inventory/purchase-orders'
    ],
    // Its pages come with KAN-505, together with the purchase orders.
    ['M05.10', 'suppliers', 'Suppliers', 'page', 'R2', '/dashboard/inventory/suppliers']
  ]),
  mod('M06', 'stores', 'Stores', 'stores', [
    ['M06.1', 'cities', 'Cities', 'page', 'R1', '/dashboard/stores/cities'],
    ['M06.2', 'list', 'Dark Stores', 'page', 'R1', '/dashboard/stores'],
    ['M06.3', 'area', 'Service Area', 'detail', 'R1', '/dashboard/stores/[id]/area'],
    ['M06.4', 'timings', 'Store Timings', 'detail', 'R1', '/dashboard/stores/[id]/timings'],
    [
      'M06.5',
      'capacity',
      'Promise Time and Capacity',
      'detail',
      'R1-lite',
      '/dashboard/stores/[id]/capacity'
    ],
    ['M06.6', 'staff', 'Store Staff', 'detail', 'R1', '/dashboard/stores/[id]/staff'],
    [
      'M06.7',
      'serviceability',
      'Serviceability Checker',
      'page',
      'R1',
      '/dashboard/stores/serviceability'
    ]
  ]),
  mod('M07', 'pricing', 'Pricing', 'pricing', [
    ['M07.1', 'price-list', 'Store Price List', 'page', 'R1', '/dashboard/pricing'],
    ['M07.2', 'rules', 'Price Rules', 'page', 'R1-lite', '/dashboard/pricing/rules'],
    ['M07.3', 'fees', 'Fees', 'page', 'R1', '/dashboard/pricing/fees'],
    ['M07.4', 'coupons', 'Coupons', 'page', 'R1-lite', '/dashboard/pricing/coupons'],
    ['M07.5', 'offers', 'Offers and Combos', 'page', 'R2', '/dashboard/pricing/offers'],
    ['M07.6', 'history', 'Price History', 'page', 'R1', '/dashboard/pricing/history']
  ]),
  mod('M08', 'finance', 'Finance', 'finance', [
    ['M08.1', 'transactions', 'Transactions', 'page', 'R1', '/dashboard/finance/transactions'],
    [
      'M08.2',
      'transaction-detail',
      'Transaction Detail',
      'detail',
      'R1',
      '/dashboard/finance/transactions/[id]'
    ],
    ['M08.3', 'refunds', 'Refunds Queue', 'page', 'R1', '/dashboard/finance/refunds'],
    ['M08.4', 'cod', 'COD Collection', 'page', 'R1', '/dashboard/finance/cod'],
    [
      'M08.5',
      'reconciliation',
      'Reconciliation',
      'page',
      'R1-lite',
      '/dashboard/finance/reconciliation'
    ],
    ['M08.6', 'gateways', 'Gateway Routing', 'page', 'R1', '/dashboard/finance/gateways'],
    ['M08.7', 'commission', 'Commission Rules', 'page', 'R1', '/dashboard/finance/commission'],
    [
      'M08.8',
      'settlements',
      'Vendor Settlements',
      'page',
      'R1-lite',
      '/dashboard/finance/settlements'
    ],
    ['M08.9', 'invoices', 'Invoices and GST', 'page', 'R1-lite', '/dashboard/finance/invoices'],
    ['M08.10', 'franchise', 'Franchise Revenue Share', 'page', 'R2', '/dashboard/finance/franchise']
  ]),
  mod('M09', 'partners', 'Partners', 'partners', [
    [
      'M09.1',
      'onboarding',
      'Vendor Onboarding and KYC',
      'page',
      'R1',
      '/dashboard/partners/vendors/onboarding'
    ],
    ['M09.2', 'vendors', 'Vendors', 'page', 'R1', '/dashboard/partners/vendors'],
    [
      'M09.3',
      'vendor-locations',
      'Vendor Locations',
      'detail',
      'R1',
      '/dashboard/partners/vendors/[id]/locations'
    ],
    [
      'M09.4',
      'vendor-listings',
      'Vendor Listings',
      'detail',
      'R1',
      '/dashboard/partners/vendors/[id]/listings'
    ],
    [
      'M09.5',
      'vendor-performance',
      'Vendor Performance',
      'detail',
      'R2',
      '/dashboard/partners/vendors/[id]/performance'
    ],
    ['M09.6', 'franchise', 'Franchise Partners', 'page', 'R2', '/dashboard/partners/franchise'],
    ['M09.7', 'fleet', 'Fleet Agencies', 'page', 'R2', '/dashboard/partners/fleet'],
    ['M09.8', 'brands', 'Brand Partners and API Keys', 'page', 'R2', '/dashboard/partners/brands']
  ]),
  mod('M10', 'delivery', 'Delivery', 'delivery', [
    ['M10.1', 'riders', 'Riders', 'page', 'R2', '/dashboard/delivery/riders'],
    ['M10.2', 'assignments', 'Assignment Monitor', 'page', 'R2', '/dashboard/delivery/assignments'],
    ['M10.3', 'tracking', 'Live Tracking', 'page', 'R2', '/dashboard/delivery/tracking'],
    ['M10.4', 'proofs', 'Delivery Proof', 'page', 'R2', '/dashboard/delivery/proofs'],
    ['M10.5', 'payouts', 'Rider Payouts', 'page', 'R2', '/dashboard/delivery/payouts']
  ]),
  mod('M11', 'access', 'Access Control', 'access', [
    ['M11.1', 'users', 'Staff Users', 'page', 'R1', '/dashboard/access/users'],
    ['M11.2', 'roles', 'Roles', 'page', 'R1', '/dashboard/access/roles'],
    ['M11.3', 'permissions', 'Permissions Matrix', 'detail', 'R1', '/dashboard/access/roles/[id]'],
    ['M11.4', 'scope', 'Access Scope', 'action', 'R1'],
    ['M11.5', 'security', 'Login Security', 'page', 'R1', '/dashboard/access/security'],
    ['M11.6', 'audit', 'Audit Log', 'page', 'R1', '/dashboard/access/audit']
  ]),
  mod('M12', 'support', 'Support', 'support', [
    ['M12.1', 'tickets', 'Tickets', 'page', 'R1-lite', '/dashboard/support/tickets'],
    [
      'M12.2',
      'ticket-detail',
      'Ticket Resolution',
      'detail',
      'R1-lite',
      '/dashboard/support/tickets/[id]'
    ],
    ['M12.3', 'faq', 'FAQ and Help Content', 'page', 'R2', '/dashboard/support/faq'],
    ['M12.4', 'chat', 'Live Chat and Call', 'page', 'R2', '/dashboard/support/chat'],
    ['M12.5', 'bot', 'AI Chatbot Console', 'page', 'R2', '/dashboard/support/bot']
  ]),
  mod('M13', 'content', 'Content', 'content', [
    ['M13.1', 'banners', 'Home Banners', 'page', 'R1-lite', '/dashboard/content/banners'],
    ['M13.2', 'home', 'Home Layout', 'page', 'R2', '/dashboard/content/home'],
    [
      'M13.3',
      'templates',
      'Notification Templates',
      'page',
      'R1-lite',
      '/dashboard/content/templates'
    ],
    ['M13.4', 'campaigns', 'Campaigns', 'page', 'R2', '/dashboard/content/campaigns'],
    ['M13.5', 'pages', 'Static Pages', 'page', 'R1', '/dashboard/content/pages']
  ]),
  mod('M14', 'reports', 'Reports', 'reports', [
    ['M14.1', 'sales', 'Sales', 'page', 'R1', '/dashboard/reports/sales'],
    ['M14.2', 'orders', 'Orders', 'page', 'R1', '/dashboard/reports/orders'],
    ['M14.3', 'inventory', 'Inventory', 'page', 'R1', '/dashboard/reports/inventory'],
    ['M14.4', 'payments', 'Payments', 'page', 'R1', '/dashboard/reports/payments'],
    ['M14.5', 'vendors', 'Vendor Sales', 'page', 'R1-lite', '/dashboard/reports/vendors'],
    ['M14.6', 'exports', 'Export Center', 'page', 'R1-lite', '/dashboard/reports/exports'],
    ['M14.7', 'insights', 'BI and AI Insights', 'page', 'R2', '/dashboard/reports/insights']
  ]),
  mod('M15', 'settings', 'System Settings', 'systemSettings', [
    ['M15.1', 'platform', 'Platform Settings', 'page', 'R1', '/dashboard/settings/platform'],
    ['M15.2', 'reasons', 'Reason Codes', 'page', 'R1', '/dashboard/settings/reasons'],
    ['M15.3', 'app-versions', 'App Versions', 'page', 'R1', '/dashboard/settings/app-versions'],
    [
      'M15.4',
      'integrations',
      'Integrations',
      'page',
      'R1-lite',
      '/dashboard/settings/integrations'
    ],
    ['M15.5', 'flags', 'Feature Flags', 'page', 'R1-lite', '/dashboard/settings/flags']
  ]),
  mod('M16', 'account', 'My Account', 'account', [
    ['M16.1', 'login', 'Login', 'public', 'R1', '/login'],
    ['M16.2', 'profile', 'My Profile', 'page', 'R1', '/dashboard/account'],
    [
      'M16.3',
      'notifications',
      'My Notifications',
      'page',
      'R1-lite',
      '/dashboard/account/notifications'
    ]
  ])
];

/** Every entry, flattened, with its module. */
export const allEntries = adminModules.flatMap((module) =>
  module.entries.map((entry) => ({ module, entry }))
);
