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
import { formatDistance } from '@/features/maps/lib/coordinates';

/** Asked on Save when the pin of a store with a service area moves more than 100 m. */
export function MoveStoreDialog({
  metres,
  saving,
  onConfirm,
  onCancel
}: {
  /** How far the pin moved; null keeps the dialog closed. */
  metres: number | null;
  saving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog open={metres !== null} onOpenChange={(open) => !open && !saving && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Move this store?</DialogTitle>
          <DialogDescription>
            The new pin is {formatDistance(metres ?? 0)} from the old one. The service area stays
            where it is, so check it after saving. New orders use the new pickup point straight
            away.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type='button' variant='outline' disabled={saving} onClick={onCancel}>
            Cancel
          </Button>
          <Button type='button' loading={saving} onClick={onConfirm}>
            Move store
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
