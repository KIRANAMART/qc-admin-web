'use client';

import { Button } from '@kiranamart/ui-web';
import { formatWhenFull } from '@/features/audit-log/lib/format';
import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { PanelProblem } from '@/features/catalog-masters/shared/components/panel-problem';
import { storeName } from '@/features/pricing/shared/lib/pack-size';
import { BigNumbers } from '../../shared/components/big-numbers';
import { FactList } from '../../shared/components/fact-list';
import { signed } from '../../shared/lib/text';
import type { InventoryAbilities } from '../../types';
import { useMovement } from '../api/use-movement';
import { movedBy, referenceLabel } from '../lib/movement-text';
import { MovementBadge } from './movement-badge';
import { ReferenceLink } from './reference-link';

interface Props {
  /** Null while the panel is closed. */
  id: string | null;
  abilities: InventoryAbilities;
  onClose: () => void;
}

/** INV-W1.5 one movement, with everything that is known about it. */
export function MovementPanel({ id, abilities, onClose }: Props) {
  return (
    <MasterPanel
      open={id !== null}
      title='Movement'
      description="A movement can't be changed or deleted."
      onClose={onClose}
    >
      {id && <Loaded key={id} id={id} abilities={abilities} onClose={onClose} />}
    </MasterPanel>
  );
}

function Loaded({ id, abilities, onClose }: Props & { id: string }) {
  const { data: one, isError, error, refetch } = useMovement(id);
  if (!one) {
    return isError ? (
      <PanelProblem
        what='movement'
        error={error}
        onRetry={() => void refetch()}
        onClose={onClose}
      />
    ) : (
      <FormSkeleton label='Loading movement' fields={4} />
    );
  }
  const before = one.balance_after - one.quantity;
  return (
    <div className='flex flex-1 flex-col gap-5'>
      <div className='flex flex-col items-start gap-1 text-sm'>
        <strong className='break-words'>{one.product ?? 'Deleted product'}</strong>
        <span className='text-muted-foreground'>{storeName(one.store)}</span>
        <MovementBadge type={one.type} />
      </div>
      <BigNumbers
        numbers={[
          ['Pieces', signed(one.quantity)],
          [
            'On hand',
            `${before.toLocaleString('en-IN')} → ${one.balance_after.toLocaleString('en-IN')}`
          ]
        ]}
      />
      <FactList
        facts={[
          [
            referenceLabel(one.reference),
            <ReferenceLink key='reference' reference={one.reference} abilities={abilities} />
          ],
          ['Batch', one.batch_id ? (one.batch_number ?? 'No number') : null],
          ['By', movedBy(one)],
          ['Approved by', one.approved_by_name],
          ['When', formatWhenFull(one.created_at)],
          ['Note', one.note]
        ]}
      />
      <div className='mt-auto border-t py-4'>
        <Button type='button' variant='outline' onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  );
}
