'use client';

import { useState } from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@kiranamart/ui-web';
import { DELIVERY_LABELS } from '@/features/vendor-applications/lib/labels';
import type { DeliveryMode } from '../types';

const RADIUS = 'A location without a radius goes to Setup until the vendor sets one.';

const WHAT_CHANGES: Record<DeliveryMode, [string, string]> = {
  own_delivery: [
    "From the next order, the vendor's own riders deliver from the shop, inside the radius of each location.",
    RADIUS
  ],
  company_delivery: [
    "From the next order, our riders pick up from the vendor's shop and deliver. The vendor pays for this service.",
    RADIUS
  ],
  dark_store_stock: [
    'The vendor keeps its stock in our dark stores and we deliver from there. Products go on sale after the stock arrives.',
    'The radius of each location is kept but not used.'
  ]
};

/** Asked on Save, because it changes what customers see and what the vendor pays. */
export function ChangeDeliveryDialog({
  mode,
  saving,
  onConfirm,
  onCancel
}: {
  /** The new mode; null keeps the dialog closed. */
  mode: DeliveryMode | null;
  saving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  // Kept while the dialog fades out, so its text doesn't change.
  const [shown, setShown] = useState<DeliveryMode>('own_delivery');
  if (mode && mode !== shown) setShown(mode);
  const [change, locations] = WHAT_CHANGES[shown];

  return (
    <Dialog open={mode !== null} onOpenChange={(open) => !open && !saving && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change to {DELIVERY_LABELS[shown]}?</DialogTitle>
          <DialogDescription>{change}</DialogDescription>
        </DialogHeader>
        <p className='text-sm'>{locations} The owner gets an SMS and email about the change.</p>
        <DialogFooter>
          <Button type='button' variant='outline' disabled={saving} onClick={onCancel}>
            Cancel
          </Button>
          <Button type='button' loading={saving} onClick={onConfirm}>
            Change delivery
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
