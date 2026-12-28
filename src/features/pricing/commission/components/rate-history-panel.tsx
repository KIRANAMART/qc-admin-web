'use client';

import { useState } from 'react';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { HistoryFilter } from '../../settings/components/history-filter';
import { SettingHistory } from '../../settings/components/setting-history';
import type { VendorRate } from '../../types';
import { useRateHistory } from '../api/use-rate-history';
import { rateChangeTitle } from '../lib/rate-text';

type Named = Pick<VendorRate, 'vendor_id' | 'vendor_name'>;

export function RateHistoryPanel({
  open,
  vendor,
  vendors,
  onClose
}: {
  open: boolean;
  /** Chosen first, from the menu of a row; null: all. */
  vendor: Named | null;
  /** To pick from: the vendors of the list. */
  vendors: Named[];
  onClose: () => void;
}) {
  return (
    <MasterPanel
      open={open}
      title='Change history'
      description='Every change of the commission, newest first.'
      onClose={onClose}
    >
      <RateHistory vendor={vendor} vendors={vendors} onClose={onClose} />
    </MasterPanel>
  );
}

function RateHistory({
  vendor,
  vendors,
  onClose
}: {
  vendor: Named | null;
  vendors: Named[];
  onClose: () => void;
}) {
  const [picked, setPicked] = useState(vendor?.vendor_id ?? null);
  const [cursor, setCursor] = useState<string>();
  const history = useRateHistory({ vendorId: picked ?? undefined, cursor });
  return (
    <SettingHistory
      history={history}
      filter={
        <HistoryFilter
          label='Vendor'
          all='Default and all vendors'
          options={vendors.map((one) => ({ value: one.vendor_id, label: one.vendor_name }))}
          value={picked}
          onChange={(next) => {
            setPicked(next);
            setCursor(undefined);
          }}
        />
      }
      titleOf={rateChangeTitle}
      whereOf={({ vendor_number: number }) => number}
      onMove={setCursor}
      onClose={onClose}
    />
  );
}
