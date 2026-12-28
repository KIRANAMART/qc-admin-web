import { forbidden } from 'next/navigation';
import { FinishPage } from '@/features/inventory/inward/components/finish-page';
import { buyingAbilities, RECEIVE_PERMISSION } from '@/features/inventory/shared/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Check and finish' };

// The last look before the goods are in the stock (INV-W2.4).
export default async function Page({ params }: { params: Promise<{ number: string }> }) {
  const abilities = buyingAbilities(await requireAccess('M05.2'));
  if (!abilities.canReceive) {
    rememberNeededPermission(RECEIVE_PERMISSION);
    forbidden();
  }
  const { number } = await params;
  return <FinishPage id={number} abilities={abilities} />;
}
