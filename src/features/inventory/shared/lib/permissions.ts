import type { SessionUser } from '@/lib/auth/types';
import { can } from '@/lib/rbac/can';
import type { BuyingAbilities, InventoryAbilities } from '../../types';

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
    canOrder: may('inventory.purchase-orders.create'),
    canOpenOrders: may('orders.detail'),
    canOpenReceipts: may('inventory.inward.view'),
    wholeCities: scopeLevel !== 'stores',
    canViewCategories: may('catalog.categories'),
    canViewBrands: may('catalog.brands')
  };
}

export const CREATE_ORDER_PERMISSION = 'inventory.purchase-orders.create';
export const EDIT_ORDER_PERMISSION = 'inventory.purchase-orders.edit';
export const CREATE_SUPPLIER_PERMISSION = 'inventory.suppliers.create';
export const EDIT_SUPPLIER_PERMISSION = 'inventory.suppliers.edit';
export const RECEIVE_PERMISSION = 'inventory.inward.create';

/** For suppliers, purchase orders, goods inward and batches (KAN-505). */
export function buyingAbilities({
  permissions,
  scopeLevel
}: Pick<SessionUser, 'permissions' | 'scopeLevel'>): BuyingAbilities {
  const may = (code: string) => can(permissions, code);
  const wholeCity = scopeLevel !== 'stores';
  return {
    canViewSuppliers: may('inventory.suppliers.view'),
    canAddSuppliers: wholeCity && may(CREATE_SUPPLIER_PERMISSION),
    canEditSuppliers: wholeCity && may(EDIT_SUPPLIER_PERMISSION),
    canDeleteSuppliers: wholeCity && may('inventory.suppliers.delete'),
    allCities: scopeLevel === 'platform',
    canViewOrders: may('inventory.purchase-orders.view'),
    canCreateOrders: may(CREATE_ORDER_PERMISSION),
    canEditOrders: may(EDIT_ORDER_PERMISSION),
    canDeleteOrders: may('inventory.purchase-orders.delete'),
    canApproveOrders: may('inventory.purchase-orders.approve'),
    canViewReceipts: may('inventory.inward.view'),
    canReceive: may(RECEIVE_PERMISSION),
    canViewBatches: may('inventory.batches.view'),
    canCorrectBatches: may('inventory.batches.edit'),
    canTakeOff: may('inventory.adjustments.create'),
    canSetPrices: may('pricing.price-list.edit'),
    canViewMovements: may('inventory.ledger.view'),
    canViewLowStock: may('inventory.alerts.view')
  };
}
