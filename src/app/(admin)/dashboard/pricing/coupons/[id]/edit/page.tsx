import { CouponEdit } from '@/features/pricing/coupons/components/coupon-edit';
import { couponAbilities } from '@/features/pricing/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Coupon' };

// PRC-W3.2 edit. Without pricing.coupons.edit, or for a coupon of other cities, it is read only.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const abilities = couponAbilities(await requireAccess('M07.4'));
  return <CouponEdit id={(await params).id} abilities={abilities} />;
}
