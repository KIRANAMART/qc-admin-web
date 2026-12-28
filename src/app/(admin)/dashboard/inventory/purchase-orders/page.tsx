import { OrdersPage } from '@/features/inventory/purchase-orders/components/orders-page';
import { buyingAbilities } from '@/features/inventory/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Purchase orders' };

// M05.9 Purchase orders (INV-W2.2). ?store=all lists every store, ?status=late those that are overdue.
export default async function Page() {
  const user = await requireAccess('M05.9');
  return <OrdersPage abilities={buyingAbilities(user)} />;
}
