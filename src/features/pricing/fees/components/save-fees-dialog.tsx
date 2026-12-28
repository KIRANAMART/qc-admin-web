import { SettingDialog } from '../../settings/components/setting-dialog';
import { ChangeLines } from '../../settings/components/change-lines';
import { shortListOf, type ChangeLine } from '../../settings/lib/text';
import type { FeeKind, PlaceFees } from '../../types';
import { ownPlacesIn, placeName } from '../lib/places';

/** Always shown before fees are saved: every value, and the places that stay as they are. */
export function SaveFeesDialog({
  places,
  place,
  kind,
  first,
  lines,
  example,
  saving,
  onConfirm,
  onCancel
}: {
  places: PlaceFees[];
  place: PlaceFees;
  kind: FeeKind;
  /** The place gets its first own fees. */
  first: boolean;
  lines: ChangeLine[];
  /** "An order of ₹80 pays ₹137.00 instead of ₹130.00." */
  example: string | null;
  saving: boolean;
  onConfirm: (note: string | null) => void;
  onCancel: () => void;
}) {
  const staying = ownPlacesIn(places, place, kind).map(placeName);
  return (
    <SettingDialog
      title={
        first
          ? `Set own fees for ${placeName(place)}?`
          : kind === 'delivery'
            ? 'Change the delivery fee?'
            : 'Change these fees?'
      }
      intro={
        <>
          <strong>{placeName(place)}.</strong>{' '}
          {first && 'From now on it no longer follows the general fees. '}
          {staying.length > 0 &&
            (staying.length === 1
              ? `${staying[0]} has its own fees and stays as it is.`
              : `${shortListOf(staying)} have their own fees and stay as they are.`)}
        </>
      }
      confirmLabel='Save fees'
      saving={saving}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <ChangeLines lines={lines} />
      {example && <p>{example}</p>}
      <p>
        It counts for new orders within a minute. A customer who is paying right now keeps the old
        fees.
      </p>
    </SettingDialog>
  );
}
