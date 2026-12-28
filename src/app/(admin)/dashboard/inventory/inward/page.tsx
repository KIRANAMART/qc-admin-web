import { InwardPage } from '@/features/inventory/inward/components/inward-page';
import { buyingAbilities } from '@/features/inventory/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Goods inward' };

// M05.2 Goods inward (INV-W2.4). ?tab=done shows what was received.
export default async function Page() {
  const user = await requireAccess('M05.2');
  return <InwardPage abilities={buyingAbilities(user)} />;
}
