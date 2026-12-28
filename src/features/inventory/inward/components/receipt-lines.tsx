import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@kiranamart/ui-web';
import { PackSizePicture } from '@/features/pricing/shared/components/pack-size-cell';
import type { GoodsReceiptLine } from '../../types';
import type { UnsentLines } from '../hooks/use-receiving';
import { lineText, withUnsent } from '../lib/line-state';
import { LineCheckBadge } from './line-check-badge';

interface Props {
  lines: GoodsReceiptLine[];
  /** Counted without a connection. */
  unsent?: UnsentLines;
  /** Without it the list is only to look at. */
  onCount?: (line: GoodsReceiptLine) => void;
}

/** The products of a delivery: what should come and what came. Cards on a phone. */
export function ReceiptLines({ lines, unsent = {}, onCount }: Props) {
  const shown = lines.map((line) => {
    const mine = unsent[line.id];
    return { line: mine ? withUnsent(line, mine.body) : line, mine };
  });
  return (
    <>
      <div className='hidden overflow-hidden rounded-lg border md:block print:block'>
        <Table aria-label='Products of this delivery'>
          <TableHeader className='bg-muted'>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead className='text-right'>To come</TableHead>
              <TableHead className='text-right'>Came</TableHead>
              <TableHead>Check</TableHead>
              {onCount && (
                <TableHead>
                  <span className='sr-only'>Actions</span>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map(({ line, mine }) => (
              <TableRow key={line.id}>
                <TableCell className='min-w-64 whitespace-normal'>
                  <div className='flex items-center gap-3'>
                    {line.pack_size && <PackSizePicture packSize={line.pack_size} />}
                    <span className='flex min-w-0 flex-col'>
                      <span className='font-medium'>{line.product_name}</span>
                      <span className='text-muted-foreground text-xs'>{lineText(line)}</span>
                      {note(mine)}
                    </span>
                  </div>
                </TableCell>
                <TableCell className='text-right tabular-nums'>{line.expected}</TableCell>
                <TableCell className='text-right font-medium tabular-nums'>{line.came}</TableCell>
                <TableCell>
                  <LineCheckBadge line={line} />
                </TableCell>
                {onCount && (
                  <TableCell className='text-right'>
                    <CountButton line={line} onCount={onCount} />
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul
        aria-label='Products of this delivery'
        className='flex flex-col gap-2 md:hidden print:hidden'
      >
        {shown.map(({ line, mine }) => (
          <li key={line.id} className='flex items-start gap-3 rounded-lg border p-3 text-sm'>
            {line.pack_size && <PackSizePicture packSize={line.pack_size} className='size-11' />}
            <div className='flex min-w-0 flex-1 flex-col items-start gap-1'>
              <span className='font-medium break-words'>{line.product_name}</span>
              <span className='tabular-nums'>
                {line.came === null ? (
                  `${line.expected} to come`
                ) : (
                  <>
                    <strong>{line.came}</strong> of {line.expected} came
                  </>
                )}
              </span>
              <LineCheckBadge line={line} />
              {line.came !== null && (
                <span className='text-muted-foreground text-xs'>{lineText(line)}</span>
              )}
              {note(mine)}
            </div>
            {onCount && <CountButton line={line} onCount={onCount} />}
          </li>
        ))}
      </ul>
    </>
  );
}

function CountButton({
  line,
  onCount
}: {
  line: GoodsReceiptLine;
  onCount: (line: GoodsReceiptLine) => void;
}) {
  const counted = line.came !== null;
  const label = counted ? 'Change' : 'Count';
  return (
    <Button
      type='button'
      variant={counted ? 'outline' : 'default'}
      className='max-md:h-11'
      aria-label={`${label} ${line.product_name}`}
      onClick={() => onCount(line)}
    >
      {label}
    </Button>
  );
}

function note(mine: UnsentLines[string] | undefined) {
  return (
    mine && (
      <span className='text-destructive text-xs font-medium'>
        {mine.problem ?? 'Not sent yet, kept on this device'}
      </span>
    )
  );
}
