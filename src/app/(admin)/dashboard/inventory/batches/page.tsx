import { BatchesPage } from '@/features/inventory/batches/components/batches-page';
import { buyingAbilities } from '@/features/inventory/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Batches and expiry' };

// M05.3 Batches and expiry (INV-W2.5). ?days=30 looks further ahead, ?store=all compares the stores.
export default async function Page() {
  const user = await requireAccess('M05.3');
  return <BatchesPage abilities={buyingAbilities(user)} />;
}
