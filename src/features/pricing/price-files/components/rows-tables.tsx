import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import { formatPaise } from '@/features/products/lib/money';
import type { PriceFileRow } from '../../types';

/** A line with a city code gives one row per store. */
const keyOf = ({ line, store_code: store, sku }: PriceFileRow, index: number) =>
  `${line} ${store} ${sku} ${index}`;
const nameOf = ({ product, sku }: PriceFileRow) => product ?? (sku || 'No SKU');

/** What stands in the file in the column with the problem. */
function writtenIn(row: PriceFileRow) {
  switch (row.problem_column) {
    case 'store_code':
      return row.store_code;
    case 'sku':
      return row.sku;
    case 'selling_price':
      return row.written;
    default:
      return null;
  }
}

/** One line per problem, with the line number of the file. */
export function ProblemRows({ rows }: { rows: PriceFileRow[] }) {
  return (
    <>
      <div className='hidden overflow-hidden rounded-lg border md:block'>
        <Table aria-label='Problems'>
          <TableHeader className='bg-muted'>
            <TableRow>
              <TableHead>Line</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Store</TableHead>
              <TableHead>In your file</TableHead>
              <TableHead>Problem</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow key={keyOf(row, index)}>
                <TableCell className='tabular-nums'>{row.line}</TableCell>
                <TableCell className='font-medium break-words whitespace-normal'>
                  {nameOf(row)}
                </TableCell>
                <TableCell>{row.store_code || 'None'}</TableCell>
                <TableCell className='break-words whitespace-normal'>
                  <span className='text-muted-foreground block text-xs'>
                    {row.problem_column ?? 'whole row'}
                  </span>
                  {writtenIn(row)}
                </TableCell>
                <TableCell className='whitespace-normal'>{row.problem}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul aria-label='Problems' className='flex flex-col gap-2 md:hidden'>
        {rows.map((row, index) => (
          <li key={keyOf(row, index)} className='flex flex-col gap-1 rounded-lg border p-3 text-sm'>
            <span className='font-medium break-words'>{nameOf(row)}</span>
            <span>{row.problem}</span>
            <span className='text-muted-foreground break-words'>
              Line {row.line}, {row.problem_column ?? 'whole row'}
              {writtenIn(row) && `: ${writtenIn(row)}`}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

const paise = (amount: number | null) => (amount === null ? 'None' : formatPaise(amount));

function lookAgain({ look_again: why, cost_paise: cost }: PriceFileRow) {
  if (why === null) return null;
  return why === 'below_cost'
    ? cost === null
      ? 'Below the buying cost'
      : `Below the buying cost of ${formatPaise(cost)}`
    : "More than 50% away from today's price";
}

/** Old and new price side by side. */
export function ChangeRows({ rows, label }: { rows: PriceFileRow[]; label: string }) {
  return (
    <>
      <div className='hidden overflow-hidden rounded-lg border md:block'>
        <Table aria-label={label}>
          <TableHeader className='bg-muted'>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>Store</TableHead>
              <TableHead>Before</TableHead>
              <TableHead>New price</TableHead>
              <TableHead>Look again</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow key={keyOf(row, index)}>
                <TableCell className='font-medium break-words whitespace-normal'>
                  {nameOf(row)}
                </TableCell>
                <TableCell>{row.store_code}</TableCell>
                <TableCell className='text-muted-foreground tabular-nums'>
                  {paise(row.old_price_paise)}
                </TableCell>
                <TableCell className='tabular-nums'>
                  <strong>{paise(row.new_price_paise)}</strong>
                  {row.to_rule && (
                    <span className='text-muted-foreground block text-xs'>from the rule</span>
                  )}
                </TableCell>
                <TableCell className='whitespace-normal'>{lookAgain(row)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul aria-label={label} className='flex flex-col gap-2 md:hidden'>
        {rows.map((row, index) => (
          <li key={keyOf(row, index)} className='flex flex-col gap-1 rounded-lg border p-3 text-sm'>
            <span className='font-medium break-words'>{nameOf(row)}</span>
            <span className='text-muted-foreground text-xs'>{row.store_code}</span>
            <span className='tabular-nums'>
              {paise(row.old_price_paise)} <span aria-hidden='true'>→</span>
              <span className='sr-only'>to</span> <strong>{paise(row.new_price_paise)}</strong>
              {row.to_rule && ' from the rule'}
            </span>
            {lookAgain(row) && <span>{lookAgain(row)}</span>}
          </li>
        ))}
      </ul>
    </>
  );
}
