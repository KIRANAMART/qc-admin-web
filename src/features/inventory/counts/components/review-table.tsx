'use client';

import { useId } from 'react';
import {
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@kiranamart/ui-web';
import {
  SkeletonCards,
  SkeletonRows
} from '@/features/catalog-masters/shared/components/list-skeletons';
import { ProductCell } from '../../shared/components/product-cell';
import { SignedPieces } from '../../shared/components/signed-pieces';
import { TwoLines } from '../../shared/components/two-lines';
import { signedPaise, stockName } from '../../shared/lib/text';
import type { CountLine } from '../../types';
import type { Marks } from '../lib/review';

interface Props {
  lines: CountLine[];
  loading: boolean;
  marks: Marks;
  /** Undefined = nothing can be ticked here. */
  onMark?: (line: CountLine, again: boolean) => void;
  /** Number of the count that has the recounted lines. */
  countedAgainIn: string | null;
  /** The differences are in the stock. */
  applied: boolean;
}

/** Expected and counted side by side, the largest difference in money first. */
export function ReviewTable(props: Props) {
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

const n = (value: number | null) => value?.toLocaleString('en-IN') ?? '';

const valueOf = ({ difference, difference_paise: paise }: CountLine) =>
  difference === 0 ? '' : paise === null ? 'Not known' : signedPaise(paise);

function Remark({ line }: { line: CountLine }) {
  if (line.is_blocked) {
    return <span className='text-destructive text-xs'>{n(line.reserved)} are in open orders</span>;
  }
  return line.is_large ? (
    <span className='text-warning-foreground dark:text-warning text-xs'>Large difference</span>
  ) : null;
}

function Decision({
  line,
  marks,
  onMark,
  countedAgainIn,
  applied
}: Omit<Props, 'lines' | 'loading'> & { line: CountLine }) {
  // The table and the cards are both on the page, so each needs its own.
  const id = useId();
  if (line.recount && countedAgainIn) {
    return <span className='text-muted-foreground text-xs'>Counted again in {countedAgainIn}</span>;
  }
  if (!line.difference) return null;
  if (applied) return <span className='text-muted-foreground text-xs'>Stock changed</span>;
  if (!onMark) return null;
  if (line.is_blocked) {
    return <span className='text-destructive text-xs'>Has to be counted again</span>;
  }
  return (
    <label htmlFor={id} className='flex min-h-9 items-center gap-2 text-sm'>
      <Checkbox
        id={id}
        checked={marks.has(line.id)}
        aria-label={`Count ${stockName(line.pack_size)} again`}
        onCheckedChange={(checked) => onMark(line, checked)}
      />
      Count again
    </label>
  );
}

function Rows({ lines, loading, ...rest }: Props) {
  return (
    <Table aria-label='Counted products' aria-busy={loading || undefined}>
      <TableHeader className='bg-muted'>
        <TableRow>
          <TableHead>Product</TableHead>
          <TableHead>Expected</TableHead>
          <TableHead>Counted</TableHead>
          <TableHead>Difference</TableHead>
          <TableHead>Value</TableHead>
          <TableHead>
            <span className='sr-only'>Decision</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading ? (
          <SkeletonRows columns={6} rows={5} />
        ) : (
          lines.map((line) => (
            <TableRow key={line.id}>
              <TableCell className='min-w-52'>
                <ProductCell packSize={line.pack_size} />
              </TableCell>
              <TableCell className='tabular-nums'>{n(line.expected)}</TableCell>
              <TableCell className='font-medium tabular-nums'>{n(line.counted)}</TableCell>
              <TableCell>
                <TwoLines second={<Remark line={line} />}>
                  <SignedPieces n={line.difference ?? 0} />
                </TwoLines>
              </TableCell>
              <TableCell className='tabular-nums'>{valueOf(line)}</TableCell>
              <TableCell>
                <Decision line={line} {...rest} />
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}

function Cards({ lines, loading, ...rest }: Props) {
  if (loading) return <SkeletonCards label='Loading products' />;
  return (
    <ul aria-label='Counted products' className='flex flex-col gap-2'>
      {lines.map((line) => (
        <li key={line.id} className='flex flex-col gap-1.5 rounded-lg border p-3 text-sm'>
          <div className='flex items-start justify-between gap-3'>
            <ProductCell packSize={line.pack_size} />
            <span className='flex shrink-0 flex-col items-end'>
              <SignedPieces n={line.difference ?? 0} className='text-base' />
              <span className='text-muted-foreground text-xs tabular-nums'>{valueOf(line)}</span>
            </span>
          </div>
          <span className='tabular-nums'>
            Expected {n(line.expected)}, counted <strong>{n(line.counted)}</strong>
          </span>
          <Remark line={line} />
          <Decision line={line} {...rest} />
        </li>
      ))}
    </ul>
  );
}
