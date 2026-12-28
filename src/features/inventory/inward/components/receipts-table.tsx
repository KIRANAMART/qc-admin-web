import Link from 'next/link';
import {
  Badge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@kiranamart/ui-web';
import { formatWhen } from '@/features/audit-log/lib/format';
import {
  SkeletonCards,
  SkeletonRows
} from '@/features/catalog-masters/shared/components/list-skeletons';
import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { TwoLines } from '../../shared/components/two-lines';
import { receiptHref } from '../../shared/lib/paths';
import type { GoodsReceipt } from '../../types';

interface Props {
  receipts: GoodsReceipt[];
  loading: boolean;
  showStore: boolean;
}

const Number = ({ number }: Pick<GoodsReceipt, 'number'>) => (
  <Link href={receiptHref(number)} className='font-medium underline-offset-4 hover:underline'>
    {number}
  </Link>
);

const piecesText = ({ pieces, refused_pieces: refused }: GoodsReceipt) =>
  `${countOf(pieces, 'piece')}${refused > 0 ? `, ${refused.toLocaleString('en-IN')} refused` : ''}`;

/** Null = everything that was ordered came. */
function ResultBadge({
  receipt: { refused_pieces: refused, rest_comes_later: later }
}: {
  receipt: GoodsReceipt;
}) {
  if (refused > 0) return <Badge variant='warning'>Refused</Badge>;
  return later === null ? (
    <Badge variant='success'>Received</Badge>
  ) : (
    <Badge variant='warning'>Short</Badge>
  );
}

/** Finished deliveries, the newest first. */
export function ReceiptsTable({ receipts, loading, showStore }: Props) {
  return (
    <>
      <div className='hidden overflow-hidden rounded-lg border md:block'>
        <Table aria-label='Received deliveries' aria-busy={loading || undefined}>
          <TableHeader className='bg-muted'>
            <TableRow>
              <TableHead>Goods inward</TableHead>
              <TableHead>Supplier</TableHead>
              <TableHead>Pieces</TableHead>
              <TableHead>When</TableHead>
              <TableHead>By</TableHead>
              <TableHead>Result</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <SkeletonRows columns={6} rows={8} />
            ) : (
              receipts.map((one) => (
                <TableRow key={one.id}>
                  <TableCell>
                    <TwoLines second={one.purchase_order.number}>
                      <Number number={one.number} />
                    </TwoLines>
                  </TableCell>
                  <TableCell className='min-w-40 whitespace-normal'>
                    <TwoLines second={showStore && one.store.name}>{one.supplier.name}</TwoLines>
                  </TableCell>
                  <TableCell>{piecesText(one)}</TableCell>
                  <TableCell>{one.ended_at && formatWhen(one.ended_at)}</TableCell>
                  <TableCell>{one.ended_by_name}</TableCell>
                  <TableCell>
                    <ResultBadge receipt={one} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <div className='md:hidden'>
        {loading ? (
          <SkeletonCards label='Loading deliveries' />
        ) : (
          <ul aria-label='Received deliveries' className='flex flex-col gap-2'>
            {receipts.map((one) => (
              <li key={one.id} className='flex flex-col gap-1 rounded-lg border p-3 text-sm'>
                <span className='flex items-start justify-between gap-2'>
                  <Number number={one.number} />
                  <ResultBadge receipt={one} />
                </span>
                <span>{one.supplier.name}</span>
                <span>{piecesText(one)}</span>
                <span className='text-muted-foreground text-xs'>
                  {[
                    showStore && one.store.name,
                    one.ended_at && formatWhen(one.ended_at),
                    one.ended_by_name,
                    one.purchase_order.number
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
