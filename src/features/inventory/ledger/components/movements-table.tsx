import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import { formatWhen, formatWhenFull } from '@/features/audit-log/lib/format';
import {
  SkeletonCards,
  SkeletonRows
} from '@/features/catalog-masters/shared/components/list-skeletons';
import { SignedPieces } from '../../shared/components/signed-pieces';
import { TwoLines } from '../../shared/components/two-lines';
import type { InventoryAbilities, Movement } from '../../types';
import { MOVEMENT_LABELS, movedBy } from '../lib/movement-text';
import { MovementBadge } from './movement-badge';
import { ReferenceLink } from './reference-link';

interface Props {
  movements: Movement[];
  loading: boolean;
  /** Which product it was; not needed when only one is shown. */
  withProduct: boolean;
  abilities: InventoryAbilities;
  onOpen: (movement: Movement) => void;
}

/** One line per movement. Nobody can change or delete one. Cards on a phone. */
export function MovementsTable(props: Props) {
  return (
    <>
      <div className='hidden overflow-hidden rounded-lg border md:block'>
        <Rows {...props} />
      </div>
      <div className='md:hidden'>
        <Cards {...props} />
      </div>
    </>
  );
}

const hintOf = ({ note, approved_by_name: by }: Movement) =>
  [by && `Approved by ${by}`, note].filter(Boolean).join('. ') || null;

function Rows({ movements, loading, withProduct, abilities, onOpen }: Props) {
  return (
    <Table aria-label='Movements' aria-busy={loading || undefined}>
      <TableHeader className='bg-muted'>
        <TableRow>
          <TableHead>When</TableHead>
          {withProduct && <TableHead>Product</TableHead>}
          <TableHead>What</TableHead>
          <TableHead>Pieces</TableHead>
          <TableHead>On hand after</TableHead>
          <TableHead>Belongs to</TableHead>
          <TableHead>By</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading ? (
          <SkeletonRows columns={withProduct ? 7 : 6} rows={10} />
        ) : (
          movements.map((one) => (
            <TableRow key={one.id}>
              <TableCell className='whitespace-nowrap' title={formatWhenFull(one.created_at)}>
                <WhenButton movement={one} onOpen={onOpen} />
              </TableCell>
              {withProduct && (
                <TableCell className='min-w-40 whitespace-normal'>
                  <TwoLines second={one.sku}>{one.product ?? 'Deleted product'}</TwoLines>
                </TableCell>
              )}
              <TableCell>
                <MovementBadge type={one.type} />
              </TableCell>
              <TableCell>
                <SignedPieces n={one.quantity} />
              </TableCell>
              <TableCell className='font-medium tabular-nums'>
                {one.balance_after.toLocaleString('en-IN')}
              </TableCell>
              <TableCell className='max-w-64 whitespace-normal'>
                <TwoLines second={hintOf(one)}>
                  <ReferenceLink reference={one.reference} abilities={abilities} />
                </TwoLines>
              </TableCell>
              <TableCell className='whitespace-normal'>{movedBy(one)}</TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}

function Cards({ movements, loading, withProduct, abilities, onOpen }: Props) {
  if (loading) return <SkeletonCards label='Loading movements' />;
  return (
    <ul aria-label='Movements' className='flex flex-col gap-2'>
      {movements.map((one) => (
        <li key={one.id} className='flex justify-between gap-3 rounded-lg border p-3 text-sm'>
          <div className='flex min-w-0 flex-col items-start gap-1'>
            {withProduct && (
              <strong className='break-words'>{one.product ?? 'Deleted product'}</strong>
            )}
            <MovementBadge type={one.type} />
            <ReferenceLink reference={one.reference} abilities={abilities} />
            <span className='text-muted-foreground text-xs'>
              <WhenButton movement={one} onOpen={onOpen} /> · {movedBy(one)}
            </span>
            <span className='text-muted-foreground text-xs break-words'>{hintOf(one)}</span>
          </div>
          <div className='flex shrink-0 flex-col items-end gap-0.5'>
            <SignedPieces n={one.quantity} className='text-base' />
            <span className='text-muted-foreground text-xs tabular-nums'>
              {one.balance_after.toLocaleString('en-IN')} after
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

const WhenButton = ({
  movement,
  onOpen
}: {
  movement: Movement;
  onOpen: (movement: Movement) => void;
}) => (
  <button
    type='button'
    className='underline underline-offset-4'
    aria-label={`${MOVEMENT_LABELS[movement.type]}, ${formatWhen(movement.created_at)}, open`}
    onClick={() => onOpen(movement)}
  >
    {formatWhen(movement.created_at)}
  </button>
);
