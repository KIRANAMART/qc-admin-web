import { ReceiptPage } from '@/features/inventory/inward/components/receipt-page';
import { buyingAbilities } from '@/features/inventory/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Goods inward' };

// One delivery (INV-W2.4), by number (GR-000037) or id: counting first, then what came.
export default async function Page({ params }: { params: Promise<{ number: string }> }) {
  const user = await requireAccess('M05.2');
  const { number } = await params;
  return <ReceiptPage id={number} userId={user.id} abilities={buyingAbilities(user)} />;
}
