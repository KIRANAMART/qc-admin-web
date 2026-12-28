'use client';

import { toast } from '@kiranamart/ui-web';
import { SettingDialog } from '../../settings/components/setting-dialog';
import type { VendorRate } from '../../types';
import { useRemoveVendorRate } from '../api/use-remove-vendor-rate';
import { percentText } from '../lib/rate-text';

export function RemoveRateDialog({
  rate,
  onRefused,
  onClose
}: {
  rate: VendorRate;
  onRefused: (error: unknown) => void;
  onClose: () => void;
}) {
  const remove = useRemoveVendorRate();
  return (
    <SettingDialog
      title='Back to the default rate?'
      intro={
        <>
          <strong>{rate.vendor_name}</strong> pays{' '}
          <strong>{percentText(rate.default_percent)}</strong> instead of{' '}
          {percentText(rate.percent)} for orders placed from now on. The vendor gets an SMS and an
          email.
        </>
      }
      confirmLabel='Use the default'
      saving={remove.isPending}
      onCancel={onClose}
      onConfirm={(note) =>
        remove.mutate(
          { vendorId: rate.vendor_id, version: rate.version, note },
          {
            onSuccess: () => toast.success(`${rate.vendor_name} pays the default now`),
            onError: onRefused,
            onSettled: onClose
          }
        )
      }
    />
  );
}
