import type { SessionUser } from '@/lib/auth/types';
import { can } from '@/lib/rbac/can';
import type { InventoryAbilities } from '../../types';

/** The pages of KAN-505 (goods inward, purchase orders) are not built yet. That ticket turns this on. */
const HAS_PURCHASE_ORDERS = false;

/** The backend checks all of this again; here it only hides what would answer 403. */
export function inventoryAbilities({
  permissions,
  role,
  scopeLevel
}: Pick<SessionUser, 'permissions' | 'role' | 'scopeLevel'>): InventoryAbilities {
  const may = (code: string) => can(permissions, code);
  return {
    canViewStock: may('inventory.overview.view'),
    canEditStock: may('inventory.overview.edit'),
    canViewAdjustments: may('inventory.adjustments.view'),
    canAdjust: may('inventory.adjustments.create'),
    canApproveAdjustments: may('inventory.adjustments.approve'),
    canViewCounts: may('inventory.audits.view'),
    canStartCounts: may('inventory.audits.create'),
    canCount: may('inventory.audits.edit'),
    canApproveCounts: may('inventory.audits.approve'),
    isSuperAdmin: role === 'super_admin',
    canViewMovements: may('inventory.ledger.view'),
    canViewBatches: may('inventory.batches.view'),
    canViewLowStock: may('inventory.alerts.view'),
    canOrder: HAS_PURCHASE_ORDERS && may('inventory.purchase-orders.create'),
    canOpenOrders: may('orders.detail'),
    wholeCities: scopeLevel !== 'stores',
    canViewCategories: may('catalog.categories'),
    canViewBrands: may('catalog.brands')
  };
}
