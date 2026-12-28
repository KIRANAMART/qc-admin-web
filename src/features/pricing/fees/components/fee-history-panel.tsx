'use client';

import { useState } from 'react';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { HistoryFilter } from '../../settings/components/history-filter';
import { SettingHistory } from '../../settings/components/setting-history';
import type { FeeChange, FeeKind, PlaceFees } from '../../types';
import { useFeeHistory } from '../api/use-fee-history';
import { feeChangeDetails } from '../lib/fees-text';
import { isDefault, placeName } from '../lib/places';

const TITLES: Record<FeeKind, string> = {
  delivery: 'Every change of the delivery fee, newest first.',
  charges: 'Every change of the small cart and handling fee, newest first.'
};

export function FeeHistoryPanel({
  open,
  kind,
  places,
  onClose
}: {
  open: boolean;
  kind: FeeKind;
  places: PlaceFees[];
  onClose: () => void;
}) {
  return (
    <MasterPanel open={open} title='Change history' description={TITLES[kind]} onClose={onClose}>
      <FeeHistory kind={kind} places={places} onClose={onClose} />
    </MasterPanel>
  );
}

const keyOf = ({ scope_type: type, scope_id: id }: PlaceFees) => `${type} ${id ?? ''}`;

function FeeHistory({
  kind,
  places,
  onClose
}: {
  kind: FeeKind;
  places: PlaceFees[];
  onClose: () => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const [cursor, setCursor] = useState<string>();
  const place = places.find((one) => keyOf(one) === picked);
  const history = useFeeHistory({
    kind,
    scopeType: place?.scope_type,
    scopeId: place?.scope_id ?? undefined,
    cursor
  });
  return (
    <SettingHistory
      history={history}
      filter={
        <HistoryFilter
          label='Place'
          all='All places'
          options={places.map((one) => ({
            value: keyOf(one),
            label: isDefault(one) ? 'Only the default for all cities' : placeName(one)
          }))}
          value={picked}
          onChange={(next) => {
            setPicked(next);
            setCursor(undefined);
          }}
        />
      }
      titleOf={titleOf}
      whereOf={({ scope_type: type, place_name: name, place_code: code }) =>
        type === 'all' ? 'for all cities' : `for ${type === 'store' ? `${name}, ${code}` : name}`
      }
      detailsOf={feeChangeDetails}
      onMove={setCursor}
      onClose={onClose}
    />
  );
}

const titleOf = ({ action, scope_type: type }: FeeChange) =>
  action === 'changed'
    ? 'Fees changed'
    : action === 'removed'
      ? 'Own fees removed'
      : type === 'all'
        ? 'Default fees set'
        : 'Own fees added';
