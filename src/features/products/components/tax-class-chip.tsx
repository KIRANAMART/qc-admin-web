'use client';

import { Button } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { useMasterName } from '../api/use-master-name';

/** The list came from a tax class ("View 88 products"). There is no select for it, only this. */
export function TaxClassChip({
  id,
  canLookUp,
  onRemove
}: {
  id: string;
  canLookUp: boolean;
  onRemove: () => void;
}) {
  const name = useMasterName('tax_class', canLookUp ? id : null);
  return (
    <Button
      type='button'
      variant='secondary'
      size='sm'
      className='self-start'
      aria-label='Show products of all tax classes'
      onClick={onRemove}
    >
      Tax class{name ? `: ${name}` : ''}
      <Icons.close className='size-3.5' aria-hidden='true' />
    </Button>
  );
}
