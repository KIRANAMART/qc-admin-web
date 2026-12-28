import type { Choice } from '@/features/catalog-masters/shared/components/choice-cards-field';
import type { CouponAbilities, RuleScope } from '../../types';

const STORES: Choice<RuleScope> = {
  value: 'store',
  title: 'Chosen stores',
  hint: 'One or more dark stores'
};

/** Where a coupon can work. Staff of one city can't make one for all cities. */
export function scopeChoices(
  { allCities, wholeCities }: Pick<CouponAbilities, 'allCities' | 'wholeCities'>,
  cities: { name: string }[],
  /** Of a coupon that this person can only look at. */
  saved?: RuleScope
): Choice<RuleScope>[] {
  const onlyCity = !allCities && cities.length === 1 ? cities[0] : undefined;
  return [
    ...(allCities || saved === 'all'
      ? [{ value: 'all' as const, title: 'All cities', hint: 'New cities too' }]
      : []),
    ...(wholeCities || saved === 'city'
      ? [
          {
            value: 'city' as const,
            ...(onlyCity
              ? { title: `Only ${onlyCity.name}`, hint: 'You can make coupons for your city' }
              : { title: 'Chosen cities', hint: 'All stores there' })
          }
        ]
      : []),
    STORES
  ];
}
