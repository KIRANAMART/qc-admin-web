import type { BuyingAbilities, PurchaseOrder } from '../../types';

/** What this person can do with an order now. The backend checks the same again. */
export function orderActions(
  { status, to_approve: waits }: Pick<PurchaseOrder, 'status' | 'to_approve'>,
  abilities: BuyingAbilities
) {
  const comes = status === 'sent' || status === 'partly_received';
  return {
    edit: status === 'draft' && abilities.canEditOrders,
    remove: status === 'draft' && abilities.canDeleteOrders,
    /** Approving needs both rights: the approval also sends the order. */
    approve: waits && abilities.canApproveOrders && abilities.canEditOrders,
    sendBack: waits && abilities.canApproveOrders,
    receive: comes && abilities.canReceive,
    /** Nothing came yet: cancel. Something came: close. */
    cancel: status === 'sent' && abilities.canEditOrders,
    close: status === 'partly_received' && abilities.canEditOrders,
    copy: status !== 'draft' && abilities.canCreateOrders
  };
}
