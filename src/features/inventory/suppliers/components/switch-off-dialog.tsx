'use client';

import { toast } from '@kiranamart/ui-web';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import { toProblem } from '@/features/vendor-applications/lib/problems';
import type { Supplier } from '../../types';
import { useSwitchSupplierOff } from '../api/use-switch-supplier-off';
import { useSwitchSupplierOn } from '../api/use-switch-supplier-on';

/** Says what still works. The toast can take it back. */
export function SwitchOffDialog({
  supplier: { id, name, open_orders: open },
  onClose
}: {
  supplier: Pick<Supplier, 'id' | 'name' | 'open_orders'>;
  onClose: () => void;
}) {
  const switchOff = useSwitchSupplierOff();
  const switchOn = useSwitchSupplierOn();

  const undo = () =>
    switchOn.mutateAsync(id).then(
      () => toast.success(`${name} is on again`),
      () => toast.error(`${name} is still off. Try again on its page.`)
    );

  const confirm = async () => {
    try {
      await switchOff.mutateAsync(id);
      toast.success(`${name} is switched off`, {
        action: { label: 'Undo', onClick: () => void undo() }
      });
    } catch (error) {
      toast.error(toProblem(error, `${name} was not switched off. Try again.`).message);
    }
    onClose();
  };

  return (
    <ConfirmDialog
      open
      title={`Switch off ${name}?`}
      confirmLabel='Switch off'
      destructive
      saving={switchOff.isPending}
      onConfirm={() => void confirm()}
      onCancel={onClose}
    >
      No new orders to this supplier. Orders already sent can still be received.
      {open > 0 && ' Drafts stay, but can’t be sent.'} You can switch the supplier on again at any
      time.
    </ConfirmDialog>
  );
}
