import { adjustmentsHref, countHref, orderHref, receiptHref } from '../../shared/lib/paths';
import type { InventoryAbilities, Movement, MovementType } from '../../types';

export const MOVEMENT_TYPES = [
  'receive',
  'sale',
  'return',
  'damage',
  'expiry',
  'missing',
  'found',
  'adjust',
  'count',
  'reversal'
] as const satisfies MovementType[];

export const MOVEMENT_LABELS: Record<MovementType, string> = {
  receive: 'Received',
  sale: 'Order packed',
  return: 'Came back',
  damage: 'Damaged',
  expiry: 'Expired',
  missing: 'Missing',
  found: 'Found',
  adjust: 'Correction',
  count: 'Count',
  reversal: 'Reversed'
};

const REFERENCE_LABELS: Record<string, string> = {
  adjustment: 'Adjustment',
  count: 'Stock count',
  receipt: 'Goods inward',
  order: 'Order'
};

export const referenceLabel = ({ type }: Movement['reference']) =>
  REFERENCE_LABELS[type] ?? 'Belongs to';

/** Null when there is no page for it, or the person may not open it. */
export function referenceHref(
  { type, id, number }: Movement['reference'],
  abilities: InventoryAbilities
): string | null {
  switch (type) {
    case 'adjustment':
      return abilities.canViewAdjustments ? adjustmentsHref({ id: number }) : null;
    case 'count':
      return abilities.canViewCounts ? countHref(number) : null;
    case 'receipt':
      return abilities.canOpenReceipts ? receiptHref(number) : null;
    case 'order':
      return abilities.canOpenOrders ? orderHref(id) : null;
    default:
      return null;
  }
}

export const movedBy = ({ actor_name: name }: Pick<Movement, 'actor_name'>) => name ?? 'System';
