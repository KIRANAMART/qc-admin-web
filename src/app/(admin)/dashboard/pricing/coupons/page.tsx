import { CouponsPage } from '@/features/pricing/coupons/components/coupons-page';
import { couponAbilities } from '@/features/pricing/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Coupons' };

// M07.4 Coupons (PRC-W3.1). ?status=, ?q=, ?where=, ?history=<coupon id>.
export default async function Page() {
  return <CouponsPage abilities={couponAbilities(await requireAccess('M07.4'))} />;
}
