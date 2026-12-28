'use client';

import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { PanelProblem } from '@/features/catalog-masters/shared/components/panel-problem';
import type { InventoryAbilities } from '../../types';
import { useAdjustment } from '../api/use-adjustment';
import { AdjustmentDetails } from './adjustment-details';

/** INV-W1.2 one adjustment: check it, or read it and reverse it. */
export function AdjustmentPanel({
  id,
  abilities,
  onClose
}: {
  /** Id or number; null while the panel is closed. */
  id: string | null;
  abilities: InventoryAbilities;
  onClose: () => void;
}) {
  return (
    <MasterPanel
      open={id !== null}
      title='Adjustment'
      description='Pieces that somebody took out or added by hand.'
      onClose={onClose}
    >
      {id && <Loaded key={id} id={id} abilities={abilities} onClose={onClose} />}
    </MasterPanel>
  );
}

function Loaded({
  id,
  abilities,
  onClose
}: {
  id: string;
  abilities: InventoryAbilities;
  onClose: () => void;
}) {
  const query = useAdjustment(id);
  if (query.data) {
    return (
      <AdjustmentDetails
        detail={query.data}
        abilities={abilities}
        onOutdated={() => void query.refetch()}
        onClose={onClose}
      />
    );
  }
  if (query.isError) {
    return (
      <PanelProblem
        what='adjustment'
        error={query.error}
        onRetry={() => void query.refetch()}
        onClose={onClose}
      />
    );
  }
  return <FormSkeleton label='Loading adjustment' fields={4} />;
}
