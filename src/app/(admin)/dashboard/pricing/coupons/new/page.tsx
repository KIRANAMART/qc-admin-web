import { forbidden } from 'next/navigation';
import { CouponCreate } from '@/features/pricing/coupons/components/coupon-create';
import {
  couponAbilities,
  CREATE_COUPON_PERMISSION
} from '@/features/pricing/shared/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Add coupon' };

// PRC-W3.2 add; ?copy=<coupon id> starts with the values of another one.
export default async function Page({
  searchParams
}: {
  searchParams: Promise<{ copy?: string | string[] }>;
}) {
  const abilities = couponAbilities(await requireAccess('M07.4'));
  if (!abilities.canCreate) {
    rememberNeededPermission(CREATE_COUPON_PERMISSION);
    forbidden();
  }
  const { copy } = await searchParams;
  return <CouponCreate copyOf={typeof copy === 'string' ? copy : null} abilities={abilities} />;
}
