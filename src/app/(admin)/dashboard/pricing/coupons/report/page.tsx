import { CouponReportPage } from '@/features/pricing/coupons/components/coupon-report-page';
import { couponAbilities } from '@/features/pricing/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Coupon usage' };

// PRC-W3.3. ?range=, ?where=, ?coupon=<coupon id> with ?use=counted|back.
export default async function Page() {
  return <CouponReportPage abilities={couponAbilities(await requireAccess('M07.4'))} />;
}
