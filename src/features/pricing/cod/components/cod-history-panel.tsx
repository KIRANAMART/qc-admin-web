'use client';

import { useState } from 'react';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { HistoryFilter } from '../../settings/components/history-filter';
import { SettingHistory } from '../../settings/components/setting-history';
import { useCodHistory } from '../api/use-cod-history';
import { useCodSettings } from '../api/use-cod-settings';
import { cityName, codChangeTitle } from '../lib/cod-text';

export function CodHistoryPanel({
  open,
  cityId = null,
  onClose
}: {
  open: boolean;
  /** The city that is chosen first; null: all. */
  cityId?: string | null;
  onClose: () => void;
}) {
  return (
    <MasterPanel
      open={open}
      title='Change history'
      description='Every change of cash on delivery, newest first.'
      onClose={onClose}
    >
      <CodHistory cityId={cityId} onClose={onClose} />
    </MasterPanel>
  );
}

function CodHistory({ cityId, onClose }: { cityId: string | null; onClose: () => void }) {
  const [picked, setPicked] = useState(cityId);
  const [cursor, setCursor] = useState<string>();
  const settings = useCodSettings().data ?? [];
  const history = useCodHistory({ cityId: picked ?? undefined, cursor });
  return (
    <SettingHistory
      history={history}
      filter={
        <HistoryFilter
          label='City'
          all='Default and all cities'
          options={settings.flatMap((one) =>
            one.city_id === null ? [] : { value: one.city_id, label: cityName(one) }
          )}
          value={picked}
          onChange={(next) => {
            setPicked(next);
            setCursor(undefined);
          }}
        />
      }
      titleOf={codChangeTitle}
      whereOf={() => null}
      onMove={setCursor}
      onClose={onClose}
    />
  );
}
