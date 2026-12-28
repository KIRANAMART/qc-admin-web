import {
  Button,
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
import { formatPaise } from '@/features/products/lib/money';
import { ProductCell } from '../../shared/components/product-cell';
import { TwoLines } from '../../shared/components/two-lines';
import { signed } from '../../shared/lib/text';
import type { Adjustment } from '../../types';
import { REASON_LABELS } from '../lib/reasons';
import { AdjustmentStatusBadge } from './adjustment-status-badge';

interface Props {
  adjustments: Adjustment[];
  loading: boolean;
  /** "Check" instead of "Open" for those that wait. */
  canApprove: boolean;
  onOpen: (adjustment: Adjustment) => void;
}

/** One line per adjustment. Cards on a phone. */
export function AdjustmentsTable(props: Props) {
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

const valueOf = ({ value_paise: value }: Adjustment) =>
  value === null ? 'Not known' : formatPaise(value);

function Rows({ adjustments, loading, ...rest }: Props) {
  return (
    <Table aria-label='Adjustments' aria-busy={loading || undefined}>
      <TableHeader className='bg-muted'>
        <TableRow>
          <TableHead>Product</TableHead>
          <TableHead>Why</TableHead>
          <TableHead>Pieces</TableHead>
          <TableHead>Value</TableHead>
          <TableHead>By</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>
            <span className='sr-only'>Open</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading ? (
          <SkeletonRows columns={7} rows={8} />
        ) : (
          adjustments.map((one) => (
            <TableRow key={one.id}>
              <TableCell className='min-w-52'>
                <ProductCell packSize={one.stock_item.pack_size} />
              </TableCell>
              <TableCell>
                <TwoLines second={one.number}>{REASON_LABELS[one.reason]}</TwoLines>
              </TableCell>
              <TableCell className='font-medium tabular-nums'>{signed(one.quantity)}</TableCell>
              <TableCell className='tabular-nums'>{valueOf(one)}</TableCell>
              <TableCell className='whitespace-normal'>
                <TwoLines second={formatWhen(one.created_at)}>{one.created_by_name}</TwoLines>
              </TableCell>
              <TableCell>
                <AdjustmentStatusBadge status={one.status} />
              </TableCell>
              <TableCell className='text-right'>
                <OpenButton adjustment={one} {...rest} />
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}

function Cards({ adjustments, loading, ...rest }: Props) {
  if (loading) return <SkeletonCards label='Loading adjustments' />;
  return (
    <ul aria-label='Adjustments' className='flex flex-col gap-2'>
      {adjustments.map((one) => (
        <li
          key={one.id}
          className='flex flex-col items-start gap-1.5 rounded-lg border p-3 text-sm'
        >
          <ProductCell packSize={one.stock_item.pack_size} />
          <span className='tabular-nums'>
            <strong>{signed(one.quantity)}</strong> {REASON_LABELS[one.reason]}, {valueOf(one)}
          </span>
          <AdjustmentStatusBadge status={one.status} />
          <span className='text-muted-foreground text-xs'>
            {one.number} · {one.created_by_name} · {formatWhen(one.created_at)}
          </span>
          <OpenButton adjustment={one} {...rest} />
        </li>
      ))}
    </ul>
  );
}

function OpenButton({
  adjustment,
  canApprove,
  onOpen
}: Pick<Props, 'canApprove' | 'onOpen'> & { adjustment: Adjustment }) {
  const check = canApprove && adjustment.status === 'waiting';
  return (
    <Button
      type='button'
      variant={check ? 'outline' : 'link'}
      size='sm'
      className={check ? undefined : 'px-0'}
      aria-label={`${check ? 'Check' : 'Open'} ${adjustment.number}`}
      onClick={() => onOpen(adjustment)}
    >
      {check ? 'Check' : 'Open'}
    </Button>
  );
}
