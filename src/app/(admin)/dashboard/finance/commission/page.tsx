import { forbidden } from 'next/navigation';
import { CommissionPage } from '@/features/pricing/commission/components/commission-page';
import { commissionAbilities, mayOpenCommission } from '@/features/pricing/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Commission' };

// M08.7 Commission (PRC-W2.3). ?rate=new|<vendor id> opens the rate of a vendor.
export default async function Page() {
  const user = await requireAccess('M08.7');
  if (!mayOpenCommission(user)) forbidden();
  return <CommissionPage abilities={commissionAbilities(user)} />;
}
