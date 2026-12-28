import { LedgerPage } from '@/features/inventory/ledger/components/ledger-page';
import { inventoryAbilities } from '@/features/inventory/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Movements' };

// M05.5 Movements (INV-W1.5). ?product= is the id of a stock item, ?id= opens one movement.
export default async function Page() {
  const user = await requireAccess('M05.5');
  return <LedgerPage abilities={inventoryAbilities(user)} />;
}
