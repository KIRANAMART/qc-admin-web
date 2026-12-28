import Link from 'next/link';
import {
  buttonVariants,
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
import { cn } from '@/lib/utils';
import { TwoLines } from '../../shared/components/two-lines';
import { countHref } from '../../shared/lib/paths';
import type { InventoryAbilities, StockCount } from '../../types';
import { actionOf, resultText, sizeText } from '../lib/count-text';
import { CountStatusBadge } from './count-status-badge';

interface Props {
  counts: StockCount[];
  loading: boolean;
  abilities: InventoryAbilities;
}

/** One line per count. Cards on a phone. */
export function CountsTable(props: Props) {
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

function Rows({ counts, loading, abilities }: Props) {
  return (
    <Table aria-label='Stock counts' aria-busy={loading || undefined}>
      <TableHeader className='bg-muted'>
        <TableRow>
          <TableHead>Count</TableHead>
          <TableHead>Pack sizes</TableHead>
          <TableHead>Started by</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Result</TableHead>
          <TableHead>
            <span className='sr-only'>Open</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading ? (
          <SkeletonRows columns={6} rows={5} />
        ) : (
          counts.map((one) => (
            <TableRow key={one.id}>
              <TableCell className='max-w-80 whitespace-normal'>
                <TwoLines second={one.number}>
                  <strong className='font-medium break-words'>{one.title}</strong>
                </TwoLines>
              </TableCell>
              <TableCell className='tabular-nums'>{sizeText(one)}</TableCell>
              <TableCell className='whitespace-normal'>
                <TwoLines second={formatWhen(one.created_at)}>{one.created_by_name}</TwoLines>
              </TableCell>
              <TableCell>
                <CountStatusBadge status={one.status} />
              </TableCell>
              <TableCell className='whitespace-normal'>
                <TwoLines second={one.is_quiet && QUIET}>{resultText(one)}</TwoLines>
              </TableCell>
              <TableCell className='text-right'>
                <OpenLink count={one} abilities={abilities} />
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}

const QUIET = 'Nobody counted for two days';

function Cards({ counts, loading, abilities }: Props) {
  if (loading) return <SkeletonCards label='Loading counts' />;
  return (
    <ul aria-label='Stock counts' className='flex flex-col gap-2'>
      {counts.map((one) => (
        <li
          key={one.id}
          className='flex flex-col items-start gap-1.5 rounded-lg border p-3 text-sm'
        >
          <div className='flex w-full items-start justify-between gap-2'>
            <strong className='min-w-0 break-words'>{one.title}</strong>
            <CountStatusBadge status={one.status} />
          </div>
          <span className='text-muted-foreground text-xs'>
            {one.number} · {sizeText(one)} pack sizes
          </span>
          <span className='text-muted-foreground text-xs'>
            {one.created_by_name} · {formatWhen(one.created_at)}
          </span>
          {resultText(one) && <span>{resultText(one)}</span>}
          {one.is_quiet && <span className='text-muted-foreground text-xs'>{QUIET}</span>}
          <OpenLink count={one} abilities={abilities} />
        </li>
      ))}
    </ul>
  );
}

function OpenLink({ count, abilities }: { count: StockCount; abilities: InventoryAbilities }) {
  const action = actionOf(count, abilities);
  const plain = action === 'Open';
  return (
    <Link
      href={countHref(count.number)}
      aria-label={`${action} ${count.number}`}
      className={cn(
        buttonVariants({ variant: plain ? 'link' : 'outline', size: 'sm' }),
        plain && 'px-0'
      )}
    >
      {action}
    </Link>
  );
}
