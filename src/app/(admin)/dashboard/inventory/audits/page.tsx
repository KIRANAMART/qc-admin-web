import { CountsPage } from '@/features/inventory/counts/components/counts-page';
import { inventoryAbilities } from '@/features/inventory/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Stock counts' };

// M05.8 Stock counts (INV-W1.3). ?start=1 opens the start of a new one.
export default async function Page() {
  const user = await requireAccess('M05.8');
  return <CountsPage abilities={inventoryAbilities(user)} />;
}
