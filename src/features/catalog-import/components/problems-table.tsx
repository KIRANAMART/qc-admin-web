import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import type { ImportProduct } from '../types';

/** One line per problem, with what stands in the file. */
export function ProblemsTable({ products }: { products: ImportProduct[] }) {
  const problems = products.flatMap(({ id, name, problems: all }) =>
    all.map((problem, index) => ({ ...problem, key: `${id}-${index}`, name }))
  );
  return (
    <>
      <div className='hidden overflow-hidden rounded-lg border md:block'>
        <Table aria-label='Problems'>
          <TableHeader className='bg-muted'>
            <TableRow>
              <TableHead>Line</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Column</TableHead>
              <TableHead>In your file</TableHead>
              <TableHead>Problem</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {problems.map(({ key, line, name, column, value, message }) => (
              <TableRow key={key}>
                <TableCell className='tabular-nums'>{line}</TableCell>
                <TableCell className='font-medium break-words whitespace-normal'>
                  {name || 'No name'}
                </TableCell>
                <TableCell>{column || 'whole row'}</TableCell>
                <TableCell className='max-w-60 break-words whitespace-normal'>
                  {value || <span className='text-muted-foreground'>empty</span>}
                </TableCell>
                <TableCell className='whitespace-normal'>{message}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul aria-label='Problems' className='flex flex-col gap-2 md:hidden'>
        {problems.map(({ key, line, name, column, value, message }) => (
          <li key={key} className='flex flex-col gap-1 rounded-lg border p-3 text-sm'>
            <span className='font-medium break-words'>{name || 'No name'}</span>
            <span>{message}</span>
            <span className='text-muted-foreground break-words'>
              Line {line}, {column || 'whole row'}
              {value && `: ${value}`}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
