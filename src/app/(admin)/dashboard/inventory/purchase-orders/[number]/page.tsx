import { OrderPage } from '@/features/inventory/purchase-orders/components/order-page';
import { buyingAbilities } from '@/features/inventory/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Purchase order' };

// One order (INV-W2.2), by number (PO-000046) or id.
export default async function Page({ params }: { params: Promise<{ number: string }> }) {
  const user = await requireAccess('M05.9');
  const { number } = await params;
  return <OrderPage id={number} abilities={buyingAbilities(user)} />;
}
