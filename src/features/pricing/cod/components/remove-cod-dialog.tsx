'use client';

import { toast } from '@kiranamart/ui-web';
import { SettingDialog } from '../../settings/components/setting-dialog';
import type { CodSetting } from '../../types';
import { useRemoveCod } from '../api/use-remove-cod';
import { cashText, cityName } from '../lib/cod-text';

export function RemoveCodDialog({
  city,
  fallback,
  onRefused,
  onClose
}: {
  city: CodSetting;
  /** What counts there afterwards. */
  fallback: CodSetting;
  onRefused: (error: unknown) => void;
  onClose: () => void;
}) {
  const remove = useRemoveCod();
  const name = cityName(city);
  return (
    <SettingDialog
      title={`Use the default in ${name}?`}
      intro={
        <>
          Cash on delivery in {name} is then <strong>{cashText(fallback)}</strong> instead of{' '}
          {cashText(city)}.
        </>
      }
      confirmLabel='Use the default'
      saving={remove.isPending}
      onCancel={onClose}
      onConfirm={(note) => {
        if (city.city_id === null) return;
        remove.mutate(
          { cityId: city.city_id, version: city.version, note },
          {
            onSuccess: () => toast.success(`${name} uses the default now`),
            onError: onRefused,
            onSettled: onClose
          }
        );
      }}
    />
  );
}
