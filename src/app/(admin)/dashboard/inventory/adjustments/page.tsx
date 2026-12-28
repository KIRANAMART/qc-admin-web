import { AdjustmentsPage } from '@/features/inventory/adjustments/components/adjustments-page';
import { inventoryAbilities } from '@/features/inventory/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Adjustments' };

// M05.4 Adjustments (INV-W1.2). ?id=AD-000214 opens one, ?status=waiting shows those that need somebody.
export default async function Page() {
  const user = await requireAccess('M05.4');
  return <AdjustmentsPage abilities={inventoryAbilities(user)} />;
}
