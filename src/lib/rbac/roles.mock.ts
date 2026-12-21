// Mock role -> permission lists (KAN-57), used only by the mock auth adapter until the
// backend RBAC (M11) sends each user's permissions from /admin/v1/me.
// Codes come from src/config/modules.ts (`<module>.<entry>`).

import type { AdminRole } from '@/lib/auth/types';

const ACCOUNT = 'account.*';

export const MOCK_ROLE_PERMISSIONS: Record<AdminRole, readonly string[]> = {
  super_admin: ['*'],
  // Everything except managing roles and the permission matrix (super admin only)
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
    'access.scope',
    'access.security',
    'access.audit',
    ACCOUNT
  ],
  city_head: [
    'dashboard.*',
    'orders.*',
    'customers.*',
    'inventory.*',
    'stores.*',
    'pricing.*',
    'partners.vendors',
    'partners.vendor-locations',
    'partners.vendor-listings',
    'support.*',
    'reports.*',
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
    'inventory.*',
    'stores.timings',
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
