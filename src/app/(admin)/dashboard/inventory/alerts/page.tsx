import { LowStockPage } from '@/features/inventory/low-stock/components/low-stock-page';
import { inventoryAbilities } from '@/features/inventory/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Low stock' };

// M05.6 Low stock (INV-W1.4). ?store=all shows all stores, ?levels=1 opens the reorder levels.
export default async function Page() {
  const user = await requireAccess('M05.6');
  return <LowStockPage abilities={inventoryAbilities(user)} />;
}
