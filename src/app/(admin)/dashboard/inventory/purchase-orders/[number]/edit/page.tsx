import { forbidden } from 'next/navigation';
import { OrderEdit } from '@/features/inventory/purchase-orders/components/order-edit';
import {
  buyingAbilities,
  EDIT_ORDER_PERMISSION
} from '@/features/inventory/shared/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Edit purchase order' };

// Only drafts can be changed (INV-W2.3).
export default async function Page({ params }: { params: Promise<{ number: string }> }) {
  const abilities = buyingAbilities(await requireAccess('M05.9'));
  if (!abilities.canEditOrders) {
    rememberNeededPermission(EDIT_ORDER_PERMISSION);
    forbidden();
  }
  const { number } = await params;
  return <OrderEdit id={number} abilities={abilities} />;
}
