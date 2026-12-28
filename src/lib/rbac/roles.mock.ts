// Mock role -> permission lists (KAN-57), used only by the mock auth adapter until the
// backend RBAC (M11) sends each user's permissions from /admin/v1/me.
// Codes come from src/config/modules.ts (`<module>.<entry>`).

import type { AdminRole } from '@/lib/auth/types';

const ACCOUNT = 'account.*';

export const MOCK_ROLE_PERMISSIONS: Record<AdminRole, readonly string[]> = {
  super_admin: ['*'],
  // Everything except changing roles and the permission matrix (super admin only)
  admin: [
    'dashboard.*',
    'orders.*',
    'customers.*',
    'catalog.*',
    'inventory.*',
    'stores.*',
    'pricing.*',
    'finance.*',
    'partners.*',
    'delivery.*',
    'support.*',
    'content.*',
    'reports.*',
    'settings.*',
    'access.users',
    // IAM-B3 action codes: may manage staff users (delete = deactivate / reactivate)
    'access.users.view',
    'access.users.create',
    'access.users.edit',
    'access.users.delete',
    // IAM-B3 system role "admin": may read roles and the matrix (no role writes) and assign
    // roles + scope to staff users.
    'access.roles',
    'access.roles.view',
    'access.permissions',
    'access.permissions.view',
    'access.scope',
    'access.scope.view',
    'access.scope.create',
    'access.scope.edit',
    'access.scope.delete',
    'access.security',
    'access.audit',
    'access.audit.view',
    ACCOUNT
  ],
  city_head: [
    'dashboard.*',
    'orders.*',
    'customers.*',
    'inventory.*',
    'stores.*',
    'pricing.*',
    // KAN-315 system role: edits and suspends the vendors of its own city, private data masked.
    'partners.vendors',
    'partners.vendors.view',
    'partners.vendors.edit',
    'partners.vendors.approve',
    'partners.vendor-locations',
    'partners.vendor-locations.view',
    'partners.vendor-listings',
    // KAN-314 system role: sees applications (masked), can't open files or decide.
    'partners.onboarding',
    'partners.onboarding.view',
    'support.*',
    'reports.*',
    // IAM-B3 system role "city_head": city staff and their access, roles read only.
    'access.users',
    'access.users.view',
    'access.users.create',
    'access.users.edit',
    'access.users.delete',
    'access.scope',
    'access.scope.view',
    'access.scope.create',
    'access.scope.edit',
    'access.scope.delete',
    'access.roles',
    'access.roles.view',
    'access.permissions',
    'access.permissions.view',
    'access.audit',
    'access.audit.view',
    ACCOUNT
  ],
  store_manager: [
    'dashboard.overview',
    'dashboard.live-orders',
    'dashboard.store-health',
    'orders.list',
    'orders.detail',
    'orders.status-update',
    'orders.missing-items',
    'orders.returns',
    // KAN-500 system role: works with the stock of its own stores, but approves nothing.
    'inventory.overview',
    'inventory.overview.view',
    'inventory.overview.edit',
    'inventory.inward',
    'inventory.inward.view',
    'inventory.inward.create',
    'inventory.batches',
    'inventory.batches.view',
    'inventory.batches.edit',
    'inventory.purchase-orders',
    'inventory.purchase-orders.view',
    'inventory.purchase-orders.create',
    'inventory.purchase-orders.edit',
    'inventory.purchase-orders.delete',
    'inventory.suppliers',
    'inventory.suppliers.view',
    'inventory.adjustments',
    'inventory.adjustments.view',
    'inventory.adjustments.create',
    'inventory.ledger',
    'inventory.ledger.view',
    'inventory.alerts',
    'inventory.alerts.view',
    'inventory.audits',
    'inventory.audits.view',
    'inventory.audits.create',
    'inventory.audits.edit',
    // KAN-260/261 system role: sees its own stores, sets timings, opens and closes them.
    'stores.list',
    'stores.list.view',
    'stores.timings',
    'stores.timings.view',
    'stores.timings.edit',
    'stores.staff',
    'reports.orders',
    'reports.inventory',
    ACCOUNT
  ],
  catalog_manager: [
    'dashboard.overview',
    'catalog.*',
    'pricing.price-list',
    'pricing.history',
    ACCOUNT
  ],
  ops_executive: [
    'dashboard.*',
    'orders.*',
    'customers.list',
    'customers.profile',
    'stores.serviceability',
    'support.*',
    ACCOUNT
  ],
  finance: [
    'dashboard.overview',
    'finance.*',
    'orders.list',
    'orders.detail',
    'orders.refund',
    'customers.wallet',
    'reports.sales',
    'reports.payments',
    'reports.vendors',
    'reports.exports',
    ACCOUNT
  ],
  support_agent: [
    'dashboard.overview',
    'support.*',
    'orders.list',
    'orders.detail',
    'customers.list',
    'customers.profile',
    'customers.wallet',
    ACCOUNT
  ],
  marketing: [
    'dashboard.overview',
    'content.*',
    'pricing.coupons',
    'pricing.offers',
    'customers.programs',
    'reports.sales',
    ACCOUNT
  ]
};
