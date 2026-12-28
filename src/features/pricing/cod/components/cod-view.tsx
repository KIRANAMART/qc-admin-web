'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button, Skeleton, buttonVariants } from '@kiranamart/ui-web';
import { EmptyPanel } from '@/components/empty-panel';
import { LoadError } from '@/features/staff-users/components/load-error';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { cn } from '@/lib/utils';
import { SettingProblemBanner } from '../../settings/components/setting-problem-banner';
import { useSettingProblem } from '../../settings/hooks/use-setting-problem';
import { wholeRupees } from '../../settings/lib/text';
import type { CodSetting } from '../../types';
import { useCodSettings } from '../api/use-cod-settings';
import { cityName, codKey, isDefaultCod } from '../lib/cod-text';
import { CodPanel } from './cod-panel';
import { CodRowActions } from './cod-row-actions';
import { CashBadge, CodTable } from './cod-table';
import { PaymentPreview } from './payment-preview';
import { RemoveCodDialog } from './remove-cod-dialog';

/** PRC-W2.4: cash on delivery, one default and a setting per city. */
export function CodView({
  selected,
  canViewCities,
  onSelect,
  onHistory
}: {
  /** The open panel: "default" or the id of a city. */
  selected: string | null;
  canViewCities: boolean;
  onSelect: (key: string | null) => void;
  onHistory: (cityId: string) => void;
}) {
  const settings = useCodSettings();
  const [toRemove, setToRemove] = useState<CodSetting | null>(null);
  const { problem, ...problems } = useSettingProblem('The own setting was');

  if (settings.isError && !settings.data) {
    return (
      <LoadError
        what='the cash settings'
        error={settings.error}
        onRetry={() => void settings.refetch()}
      />
    );
  }
  const all = settings.data?.find(isDefaultCod);
  if (!settings.data || !all) {
    return (
      <div role='status' aria-label='Loading cash settings' className='flex flex-col gap-4'>
        <div className='grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]'>
          <Skeleton className='h-32' />
          <Skeleton className='h-64' />
        </div>
        <Skeleton className='h-48' />
      </div>
    );
  }
  const cities = settings.data.filter((one) => !isDefaultCod(one));
  // A city that follows the default shows best what the default does.
  const example = cities.find(({ own }) => !own) ?? null;
  return (
    <>
      <SettingProblemBanner
        problem={problem}
        what='this setting'
        now=''
        loading={settings.isFetching}
        onLoad={() => void settings.refetch().then(problems.clear)}
      />
      <div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]'>
        <InfoCard title='Default for all cities'>
          <div className='flex items-center justify-between gap-3'>
            <div className='flex flex-col items-start gap-2 text-sm'>
              <CashBadge on={all.enabled} />
              {all.enabled ? (
                <span>
                  Up to <strong>{wholeRupees(all.max_order_paise)}</strong> to pay
                </span>
              ) : (
                <span>Only online payment</span>
              )}
            </div>
            {all.may_edit && (
              <Button
                type='button'
                variant='outline'
                aria-label='Change the default for all cities'
                onClick={() => onSelect(codKey(all))}
              >
                Change
              </Button>
            )}
          </div>
        </InfoCard>
        <PaymentPreview
          place={example ? cityName(example) : 'a new city'}
          enabled={all.enabled}
          max_order_paise={all.max_order_paise}
        />
      </div>
      <h2 className='text-lg font-semibold'>Cities</h2>
      {cities.length === 0 ? (
        <EmptyPanel title='No cities yet' text='Add a city to give it its own setting.'>
          {canViewCities && (
            <Link
              href='/dashboard/stores/cities'
              className={cn(buttonVariants({ variant: 'outline' }))}
            >
              Go to cities
            </Link>
          )}
        </EmptyPanel>
      ) : (
        <CodTable
          cities={cities}
          action={(city) => (
            <CodRowActions
              city={city}
              onChange={() => onSelect(codKey(city))}
              onRemove={() => {
                problems.clear();
                setToRemove(city);
              }}
              onHistory={() => onHistory(codKey(city))}
            />
          )}
        />
      )}
      <CodPanel
        selected={selected}
        settings={settings.data}
        onReload={async () => {
          const { data, isError } = await settings.refetch();
          return isError ? null : (data ?? null);
        }}
        onClose={() => onSelect(null)}
      />
      {toRemove && (
        <RemoveCodDialog
          city={toRemove}
          fallback={all}
          onRefused={problems.show}
          onClose={() => setToRemove(null)}
        />
      )}
    </>
  );
}
