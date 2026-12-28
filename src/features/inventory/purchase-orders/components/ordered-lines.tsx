import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import { PackSizePicture } from '@/features/pricing/shared/components/pack-size-cell';
import { formatPaise } from '@/features/products/lib/money';
import type { PurchaseOrderLine } from '../../types';

interface Props {
  lines: PurchaseOrderLine[];
  /** Before it is sent nothing can be missing. */
  sent: boolean;
}

/** What was ordered and what came. The names are those of the day of the order. */
export function OrderedLines(props: Props) {
  return (
    <>
      <div className='hidden overflow-hidden rounded-lg border md:block'>
        <Rows {...props} />
      </div>
      <Cards {...props} />
    </>
  );
}

const count = (pieces: number) => pieces.toLocaleString('en-IN');
const missingOf = ({ pieces, received_pieces: came }: PurchaseOrderLine) =>
  Math.max(0, pieces - came);

const Unusual = ({ line }: { line: PurchaseOrderLine }) =>
  line.price_is_unusual && line.last_price ? (
    <span className='text-xs font-medium'>
      Last time {formatPaise(line.last_price.price_paise)}
    </span>
  ) : null;

function Rows({ lines, sent }: Props) {
  return (
    <Table aria-label='Products of the order'>
      <TableHeader className='bg-muted'>
        <TableRow>
          <TableHead>Product</TableHead>
          <TableHead className='text-right'>Ordered</TableHead>
          <TableHead className='text-right'>Received</TableHead>
          <TableHead className='text-right'>Price, no GST</TableHead>
          <TableHead className='text-right'>GST</TableHead>
          <TableHead className='text-right'>Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {lines.map((line) => (
          <TableRow key={line.id}>
            <TableCell className='min-w-56 whitespace-normal'>
              <div className='flex items-center gap-3'>
                {line.pack_size && <PackSizePicture packSize={line.pack_size} />}
                <span className='font-medium'>{line.product_name}</span>
              </div>
            </TableCell>
            <TableCell className='text-right tabular-nums'>{count(line.pieces)}</TableCell>
            <TableCell className='text-right tabular-nums'>
              <span className='flex flex-col items-end'>
                {count(line.received_pieces)}
                {sent && line.received_pieces > 0 && missingOf(line) > 0 && (
                  <span className='text-xs font-medium'>{count(missingOf(line))} missing</span>
                )}
              </span>
            </TableCell>
            <TableCell className='text-right tabular-nums'>
              <span className='flex flex-col items-end'>
                {formatPaise(line.price_paise)}
                <Unusual line={line} />
              </span>
            </TableCell>
            <TableCell className='text-right tabular-nums'>{line.gst_rate}%</TableCell>
            <TableCell className='text-right tabular-nums'>
              {formatPaise(line.goods_paise)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Cards({ lines, sent }: Props) {
  return (
    <ul aria-label='Products of the order' className='flex flex-col gap-2 md:hidden'>
      {lines.map((line) => (
        <li key={line.id} className='flex items-start gap-3 rounded-lg border p-3 text-sm'>
          {line.pack_size && <PackSizePicture packSize={line.pack_size} />}
          <div className='flex min-w-0 flex-1 flex-col gap-0.5'>
            <span className='font-medium break-words'>{line.product_name}</span>
            <span>
              {sent
                ? `${count(line.received_pieces)} of ${count(line.pieces)} received`
                : `${count(line.pieces)} pieces`}
            </span>
            {sent && line.received_pieces > 0 && missingOf(line) > 0 && (
              <span className='text-xs font-medium'>{count(missingOf(line))} missing</span>
            )}
            <span className='text-muted-foreground text-xs'>
              {formatPaise(line.price_paise)} + {line.gst_rate}% GST
            </span>
            <Unusual line={line} />
          </div>
          <span className='tabular-nums'>{formatPaise(line.goods_paise)}</span>
        </li>
      ))}
    </ul>
  );
}
