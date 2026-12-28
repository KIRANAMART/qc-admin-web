'use client';

import { useSelector } from '@tanstack/react-form';
import { ChoiceCardsField } from '@/features/catalog-masters/shared/components/choice-cards-field';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { cn } from '@/lib/utils';
import { storeName } from '../../shared/lib/pack-size';
import type { Coupon, CouponAbilities, PriceStore } from '../../types';
import { useCouponForm } from '../hooks/use-coupon-form';
import { citiesOf } from '../lib/own-places';
import { scopeChoices } from '../lib/scope-choices';
import { PlacesField } from './places-field';

export function PlacesSection({
  stores,
  names,
  saved,
  abilities,
  disabled
}: {
  stores: PriceStore[];
  names: ReadonlyMap<string, string>;
  saved?: Coupon;
  abilities: CouponAbilities;
  disabled: boolean;
}) {
  const form = useCouponForm();
  const scope = useSelector(form.store, (state) => state.values.scope);
  const cities = citiesOf(stores);
  const choices = scopeChoices(abilities, cities, saved?.scope_type);
  // "Only Bengaluru" says it all.
  const oneCity = !abilities.allCities && cities.length === 1 && saved?.can_change !== false;
  return (
    <InfoCard title='Where'>
      <div className='flex flex-col gap-4'>
        <form.AppField name='scope'>
          {() => (
            <ChoiceCardsField
              legend='Works in'
              options={choices}
              disabled={disabled}
              className={cn(choices.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}
            />
          )}
        </form.AppField>
        {scope === 'city' && !oneCity && (
          <form.AppField name='cities'>
            {() => (
              <PlacesField
                one='city'
                options={cities.map(({ id, name }) => ({ value: id, label: name }))}
                names={names}
                disabled={disabled}
              />
            )}
          </form.AppField>
        )}
        {scope === 'store' && (
          <form.AppField name='stores'>
            {() => (
              <PlacesField
                one='store'
                options={stores.map((store) => ({
                  value: store.id,
                  label: storeName(store),
                  hint: store.city.name
                }))}
                names={names}
                disabled={disabled}
              />
            )}
          </form.AppField>
        )}
      </div>
    </InfoCard>
  );
}
