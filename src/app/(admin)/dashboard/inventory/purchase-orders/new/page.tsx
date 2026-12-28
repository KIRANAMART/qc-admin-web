import { forbidden } from 'next/navigation';
import { OrderCreate } from '@/features/inventory/purchase-orders/components/order-create';
import {
  buyingAbilities,
  CREATE_ORDER_PERMISSION
} from '@/features/inventory/shared/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'New purchase order' };

// INV-W2.3. ?store=BLR-01&items=<pack size ids> comes from the low stock page, ?supplier=<id> from a supplier.
export default async function Page({
  searchParams
}: {
  searchParams: Promise<{ items?: string | string[]; supplier?: string | string[] }>;
}) {
  const abilities = buyingAbilities(await requireAccess('M05.9'));
  if (!abilities.canCreateOrders) {
    rememberNeededPermission(CREATE_ORDER_PERMISSION);
    forbidden();
  }
  const { items, supplier } = await searchParams;
  return (
    <OrderCreate
      items={typeof items === 'string' ? items.split(',').filter(Boolean) : []}
      supplierId={typeof supplier === 'string' ? supplier : null}
      abilities={abilities}
    />
  );
}
