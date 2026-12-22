'use client';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@kiranamart/ui-web';
import { storesCount } from '../lib/format';
import type { City, CityStatus } from '../types';

/** Asked on Save when the status changes: going live, or stopping new orders. */
export function CityStatusDialog({
  city,
  nextStatus,
  saving,
  onConfirm,
  onCancel
}: {
  city: City;
  /** The status to confirm; null keeps the dialog closed. */
  nextStatus: CityStatus | null;
  saving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const goesLive = nextStatus === 'live';
  const open = city.stores.open;
  return (
    <Dialog open={nextStatus !== null} onOpenChange={(isOpen) => !isOpen && !saving && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {goesLive ? `Take ${city.name} live?` : `Stop orders in ${city.name}?`}
          </DialogTitle>
          <DialogDescription>
            {goesLive
              ? `Customers in the service areas of ${open} open ${open === 1 ? 'store' : 'stores'} can order straight away. People who asked to be notified are not messaged automatically.`
              : `New orders stop at once${open > 0 ? ` (${storesCount(open)} open now)` : ''}. Orders in progress will still be delivered. Customers will see "Coming soon".`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type='button' variant='outline' disabled={saving} onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type='button'
            variant={goesLive ? 'default' : 'destructive'}
            loading={saving}
            onClick={onConfirm}
          >
            {goesLive ? 'Go live' : 'Stop new orders'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
