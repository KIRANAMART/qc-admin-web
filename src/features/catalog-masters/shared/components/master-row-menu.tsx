'use client';

import { useRouter } from 'next/navigation';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { countOf, productsCount } from '../lib/format';
import { historyHref } from '../lib/paths';

/** Row actions of brands, attributes and tax classes. Leave out what the admin may not do. */
export function MasterRowMenu({
  record,
  open,
  productsHref,
  canViewHistory,
  switchLabel,
  onSwitch,
  onDelete
}: {
  record: { id: string; name: string; products: number };
  open?: { label: 'Edit' | 'View'; onClick: () => void };
  /** Only shown while products use the record. */
  productsHref?: string;
  canViewHistory: boolean;
  switchLabel?: 'Hide' | 'Show';
  onSwitch?: () => void;
  onDelete?: () => void;
}) {
  const router = useRouter();
  const { id, name, products } = record;
  const showProducts = productsHref !== undefined && products > 0;
  if (!open && !showProducts && !canViewHistory && !onSwitch && !onDelete) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant='outline' size='icon' aria-label={`Actions for ${name}`} />}
      >
        <Icons.moreHorizontal className='size-4' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-56'>
        {open && <DropdownMenuItem onClick={open.onClick}>{open.label}</DropdownMenuItem>}
        {showProducts && (
          <DropdownMenuItem onClick={() => router.push(productsHref)}>
            View {productsCount(products)}
          </DropdownMenuItem>
        )}
        {canViewHistory && (
          <DropdownMenuItem onClick={() => router.push(historyHref(id))}>
            View change history
          </DropdownMenuItem>
        )}
        {onSwitch && <DropdownMenuItem onClick={onSwitch}>{switchLabel}</DropdownMenuItem>}
        {onDelete && (
          <DropdownMenuItem
            variant='destructive'
            disabled={products > 0}
            onClick={onDelete}
            className='flex-col items-start gap-0'
          >
            Delete
            {products > 0 && (
              <span className='text-xs'>
                {countOf(products, 'product uses it', 'products use it')}
              </span>
            )}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
