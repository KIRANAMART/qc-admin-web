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
import { historyHref } from '@/features/catalog-masters/shared/lib/paths';
import { copyProductHref, editProductHref, productHref } from '../lib/paths';
import type { Product, ProductAbilities } from '../types';

/**
 * What can be done with one product, in the list and on its page. "See in shop" comes with the shop
 * page of the customer website (KAN-378).
 */
export function ProductRowMenu({
  product,
  abilities: { canCreate, canEdit, canDelete, canViewHistory },
  inList = false,
  onHide,
  onShow,
  onDelete
}: {
  product: Pick<Product, 'id' | 'number' | 'name' | 'status'>;
  abilities: ProductAbilities;
  /** The product page has its own Edit and Show again buttons. */
  inList?: boolean;
  onHide: () => void;
  onShow: () => void;
  onDelete: () => void;
}) {
  const router = useRouter();
  const { id, number, name, status } = product;
  const draft = status === 'draft';
  if (!inList && !canCreate && !canEdit && !canDelete && !canViewHistory) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant='outline' size='icon' aria-label={`Actions for ${name}`} />}
      >
        <Icons.moreHorizontal className='size-4' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-56'>
        {inList && (
          <DropdownMenuItem onClick={() => router.push(productHref(number))}>Open</DropdownMenuItem>
        )}
        {inList && canEdit && (
          <DropdownMenuItem onClick={() => router.push(editProductHref(number))}>
            Edit
          </DropdownMenuItem>
        )}
        {canCreate && (
          <DropdownMenuItem onClick={() => router.push(copyProductHref(number))}>
            Make a copy
          </DropdownMenuItem>
        )}
        {canViewHistory && (
          <DropdownMenuItem onClick={() => router.push(historyHref(id))}>
            View change history
          </DropdownMenuItem>
        )}
        {canEdit && status === 'active' && (
          <DropdownMenuItem onClick={onHide}>Hide</DropdownMenuItem>
        )}
        {inList && canEdit && status === 'hidden' && (
          <DropdownMenuItem onClick={onShow}>Show</DropdownMenuItem>
        )}
        {canDelete && (
          <DropdownMenuItem
            variant='destructive'
            disabled={!draft}
            onClick={onDelete}
            className='flex-col items-start gap-0'
          >
            Delete
            {!draft && <span className='text-xs'>It was on sale, hide it instead</span>}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
