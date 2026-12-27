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
import { productsCount } from '../../shared/lib/format';
import { historyHref, productsHref } from '../../shared/lib/paths';
import type { CatalogAbilities } from '../../shared/types';
import { editCategoryHref, newSubCategoryHref } from '../lib/paths';
import { canHaveChildren } from '../lib/tree';
import type { Category } from '../types';

/** Row actions. Move up / Move down do the same as dragging, also on a phone. */
export function CategoryRowMenu({
  category,
  abilities,
  move,
  onSwitch,
  onDelete
}: {
  category: Category;
  abilities: CatalogAbilities;
  /** Null while the order can't be changed (searching). */
  move: { up: (() => void) | null; down: (() => void) | null } | null;
  onSwitch: () => void;
  onDelete: () => void;
}) {
  const router = useRouter();
  const { canCreate, canEdit, canDelete, canViewProducts, canViewHistory } = abilities;
  const showProducts = canViewProducts && category.products > 0;
  if (!canCreate && !canEdit && !canDelete && !showProducts && !canViewHistory) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant='outline' size='icon' aria-label={`Actions for ${category.name}`} />
        }
      >
        <Icons.moreHorizontal className='size-4' aria-hidden='true' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-56'>
        {canEdit && (
          <DropdownMenuItem onClick={() => router.push(editCategoryHref(category.id))}>
            Edit
          </DropdownMenuItem>
        )}
        {canCreate && canHaveChildren(category) && (
          <DropdownMenuItem onClick={() => router.push(newSubCategoryHref(category.id))}>
            Add sub-category
          </DropdownMenuItem>
        )}
        {canEdit && move && (
          <>
            <DropdownMenuItem disabled={!move.up} onClick={() => move.up?.()}>
              Move up
            </DropdownMenuItem>
            <DropdownMenuItem disabled={!move.down} onClick={() => move.down?.()}>
              Move down
            </DropdownMenuItem>
          </>
        )}
        {showProducts && (
          <DropdownMenuItem onClick={() => router.push(productsHref('category', category.id))}>
            View {productsCount(category.products)}
          </DropdownMenuItem>
        )}
        {canViewHistory && (
          <DropdownMenuItem onClick={() => router.push(historyHref(category.id))}>
            View change history
          </DropdownMenuItem>
        )}
        {canEdit && (
          <DropdownMenuItem onClick={onSwitch}>
            {category.status === 'active' ? 'Hide' : 'Show'}
          </DropdownMenuItem>
        )}
        {canDelete && (
          <DropdownMenuItem variant='destructive' onClick={onDelete}>
            Delete
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
