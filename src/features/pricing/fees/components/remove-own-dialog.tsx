'use client';

import { toast } from '@kiranamart/ui-web';
import { ChangeLines } from '../../settings/components/change-lines';
import { SettingDialog } from '../../settings/components/setting-dialog';
import { shortListOf } from '../../settings/lib/text';
import type { FeeKind, PlaceFees } from '../../types';
import { useRemoveOwnFees } from '../api/use-remove-own-fees';
import { chargesLines, deliveryLines } from '../lib/fees-text';
import { hasOwn, ownPlacesIn, placeName } from '../lib/places';

/** Says what the place pays afterwards. Only the fees of the open tab are removed. */
export function RemoveOwnDialog({
  places,
  place,
  kind,
  onDone,
  onRefused,
  onCancel
}: {
  places: PlaceFees[];
  place: PlaceFees;
  kind: FeeKind;
  onDone: () => void;
  onRefused: (error: unknown) => void;
  onCancel: () => void;
}) {
  const remove = useRemoveOwnFees(kind);
  const name = placeName(place);
  const staying = ownPlacesIn(places, place, kind).map(placeName);
  const other: FeeKind = kind === 'delivery' ? 'charges' : 'delivery';
  const { delivery, charges } = place;
  const lines =
    kind === 'delivery'
      ? deliveryLines(delivery.fees, delivery.without_own ?? delivery.fees)
      : chargesLines(charges.fees, charges.without_own ?? charges.fees);
  return (
    <SettingDialog
      title={`Remove the fees of ${name}?`}
      intro={
        place.scope_type === 'store'
          ? `${name} then uses the fees of its city, or the default:`
          : `${name} then uses the default fees of all cities:`
      }
      confirmLabel='Remove own fees'
      destructive
      saving={remove.isPending}
      onConfirm={(note) =>
        remove.mutate(
          { place, version: place[kind].version, note },
          {
            onSuccess: () => {
              toast.success(`${name} has no own fees any more`);
              onDone();
            },
            onError: onRefused
          }
        )
      }
      onCancel={onCancel}
    >
      <ChangeLines lines={lines} />
      {staying.length > 0 && (
        <p>
          {shortListOf(staying)} {staying.length === 1 ? 'keeps its' : 'keep their'} own fees.
        </p>
      )}
      {hasOwn(place, other) && (
        <p>
          {other === 'delivery'
            ? 'Its own delivery fee stays, that is on the other tab.'
            : 'Its own small cart and handling fees stay, they are on the other tab.'}
        </p>
      )}
    </SettingDialog>
  );
}
