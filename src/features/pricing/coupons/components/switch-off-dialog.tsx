'use client';

import { toast } from '@kiranamart/ui-web';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { SettingDialog } from '../../settings/components/setting-dialog';
import type { Coupon } from '../../types';
import { useSwitchCouponOff } from '../api/use-switch-coupon-off';
import { useSwitchCouponOn } from '../api/use-switch-coupon-on';
import { DAY_END, longMoment } from '../lib/ist';

/** Says what happens to orders and to open carts. The toast can take it back. */
export function SwitchOffDialog({
  coupon: { id, code, used_count: used, ends_at: end },
  onFailed,
  onClose
}: {
  coupon: Coupon;
  onFailed: (error: unknown) => void;
  onClose: () => void;
}) {
  const switchOff = useSwitchCouponOff();
  const switchOn = useSwitchCouponOn();

  const undo = () =>
    switchOn.mutateAsync({ id }).then(
      () => toast.success(`${code} is on again`),
      () => toast.error(`${code} is still off. Switch it on in the tab Finished.`)
    );

  const confirm = async (note: string | null) => {
    try {
      await switchOff.mutateAsync({ id, note });
      toast.success(`${code} is switched off`, {
        action: { label: 'Undo', onClick: () => void undo() }
      });
    } catch (error) {
      onFailed(error);
    }
    onClose();
  };

  return (
    <SettingDialog
      title={`Switch off ${code}?`}
      intro='Nobody can use it any more, from now on.'
      confirmLabel='Switch off'
      savingLabel='Switching off…'
      notePlaceholder='Why, for example too expensive'
      destructive
      saving={switchOff.isPending}
      onConfirm={(note) => void confirm(note)}
      onCancel={onClose}
    >
      <ul className='flex list-disc flex-col gap-1 pl-5'>
        {used > 0 && (
          <li>
            {countOf(used, 'order')} that used it {used === 1 ? 'keeps its' : 'keep their'} discount
          </li>
        )}
        <li>Carts with this coupon lose it. The customer sees why before paying</li>
        <li>You can switch it on again until {longMoment(end, DAY_END)}</li>
      </ul>
    </SettingDialog>
  );
}
