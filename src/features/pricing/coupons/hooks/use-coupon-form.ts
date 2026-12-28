import { useTypedAppFormContext } from '@/lib/form';
import type { CouponInput } from '../schemas/coupon';

/** The coupon form around a section, with its field names typed. */
export const useCouponForm = () => useTypedAppFormContext({ defaultValues: {} as CouponInput });
