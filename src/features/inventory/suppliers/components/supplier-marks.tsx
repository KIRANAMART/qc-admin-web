import { Badge } from '@kiranamart/ui-web';
import type { Supplier } from '../../types';
import { licenceProblems } from '../lib/supplier-text';

/** Only what needs attention: switched off, and papers that ended or end soon. */
export function SupplierMarks({ supplier }: { supplier: Supplier }) {
  const problems = licenceProblems(supplier);
  if (supplier.active && problems.length === 0) return null;
  return (
    <span className='flex flex-wrap gap-1'>
      {!supplier.active && <Badge variant='outline'>Switched off</Badge>}
      {problems.map(({ name, ended }) => (
        <Badge key={name} variant={ended ? 'destructive' : 'warning'}>
          {name} {ended ? 'ended' : 'ends soon'}
        </Badge>
      ))}
    </span>
  );
}
