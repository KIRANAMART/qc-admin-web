import { forbidden } from 'next/navigation';
import { MrpRequestsPage } from '@/features/pricing/mrp-requests/components/mrp-requests-page';
import { DECIDE_MRP_PERMISSION, pricingAbilities } from '@/features/pricing/shared/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'MRP requests' };

// Part of M07.1 (PRC-W1.1). A new MRP changes the product, so it needs that right, in every city.
export default async function Page() {
  const user = await requireAccess('M07.1');
  if (!pricingAbilities(user).canDecideMrp) {
    rememberNeededPermission(`${DECIDE_MRP_PERMISSION} (All cities scope)`);
    forbidden();
  }
  return <MrpRequestsPage />;
}
