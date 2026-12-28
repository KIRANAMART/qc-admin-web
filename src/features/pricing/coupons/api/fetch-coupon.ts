import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';

/** GET /pricing/coupons/{coupon}, with the discount given so far. */
export const fetchCoupon = async (id: string) =>
  (
    await unwrap(
      browserApi().GET('/pricing/coupons/{coupon}', { params: { path: { coupon: id } } })
    )
  ).data;
