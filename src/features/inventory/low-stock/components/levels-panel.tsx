'use client';

import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import type { Store } from '../../types';
import { LevelsForm } from './levels-form';

/** INV-W1.4 "Set reorder levels": the fast way after a new store opens. */
export function LevelsPanel({
  open,
  store,
  onClose
}: {
  open: boolean;
  store: Store;
  onClose: () => void;
}) {
  return (
    <MasterPanel
      open={open}
      title='Set reorder levels'
      description='Type a level for the products you want to watch. Empty ones stay without a warning.'
      onClose={onClose}
    >
      {open && <LevelsForm key={store.id} store={store} onClose={onClose} />}
    </MasterPanel>
  );
}
