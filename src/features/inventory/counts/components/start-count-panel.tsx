'use client';

import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import type { InventoryAbilities, Store } from '../../types';
import { StartCountForm } from './start-count-form';

/** INV-W1.3 "Start a count". */
export function StartCountPanel({
  open,
  store,
  abilities,
  onClose
}: {
  open: boolean;
  store: Store;
  abilities: InventoryAbilities;
  onClose: () => void;
}) {
  return (
    <MasterPanel
      open={open}
      title='Start a count'
      description='Choose what is counted. The store can go on selling.'
      onClose={onClose}
    >
      {open && (
        <StartCountForm key={store.id} store={store} abilities={abilities} onClose={onClose} />
      )}
    </MasterPanel>
  );
}
