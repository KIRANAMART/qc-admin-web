import { CountPage } from '@/features/inventory/counts/components/count-page';
import { inventoryAbilities } from '@/features/inventory/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Stock count' };

// One stock count (INV-W1.3), by number (SC-000015) or id: counting first, then the review.
export default async function Page({ params }: { params: Promise<{ number: string }> }) {
  const user = await requireAccess('M05.8');
  const { number } = await params;
  return <CountPage number={number} userId={user.id} abilities={inventoryAbilities(user)} />;
}
