'use client';

import { useState } from 'react';
import { toast } from '@kiranamart/ui-web';
import { DeleteDialog } from '@/features/catalog-masters/shared/components/delete-dialog';
import { ConfirmDialog } from '@/features/stores/components/confirm-dialog';
import { handleApiError } from '@/lib/api/handle-api-error';
import { fetchProduct } from '../api/fetch-product';
import { useActivateProduct } from '../api/use-activate-product';
import { useDeleteProduct } from '../api/use-delete-product';
import { useHideProduct } from '../api/use-hide-product';
import { DELETE_QUESTION, hideText } from '../lib/format';
import type { Product, ProductStatus } from '../types';

export interface ActionTarget {
  id: string;
  name: string;
  status: ProductStatus;
  version: number;
  /** How many. */
  packSizes: number;
}

export const toTarget = ({
  id,
  name,
  status,
  version,
  pack_sizes: sizes
}: Pick<Product, 'id' | 'name' | 'status' | 'version'> & {
  pack_sizes: number | unknown[];
}): ActionTarget => ({
  id,
  name,
  status,
  version,
  packSizes: typeof sizes === 'number' ? sizes : sizes.length
});

/** Show, hide and delete with their questions; the same in the list and on the product page. */
export function useProductActions({ onDeleted }: { onDeleted?: () => void } = {}) {
  const activate = useActivateProduct();
  const hide = useHideProduct();
  const remove = useDeleteProduct();
  const [toHide, setToHide] = useState<ActionTarget | null>(null);
  const [toDelete, setToDelete] = useState<ActionTarget | null>(null);

  // What goes wrong shows as a toast (global error handler).
  const show = (product: ActionTarget) =>
    activate.mutate(product, {
      onSuccess: () =>
        toast.success(`${product.name} is active`, {
          description: 'On sale now where it has a price and stock.'
        })
    });
  const confirmHide = (product: ActionTarget) =>
    hide.mutate(product, {
      onSuccess: () => toast.success(`${product.name} is hidden`),
      onSettled: () => setToHide(null)
    });

  /** Someone made it active in the meantime, so what is on the screen is old. */
  async function hideInstead(id: string) {
    setToDelete(null);
    try {
      setToHide(toTarget(await fetchProduct(id)));
    } catch (error) {
      void handleApiError(error, undefined, 'mutation');
    }
  }

  const dialogs = (
    <>
      <ConfirmDialog
        open={toHide !== null}
        title={`Hide ${toHide?.name ?? ''}?`}
        confirmLabel='Hide product'
        destructive
        saving={hide.isPending}
        onConfirm={() => toHide && confirmHide(toHide)}
        onCancel={() => setToHide(null)}
      >
        {toHide && hideText(toHide.packSizes)}
      </ConfirmDialog>
      <DeleteDialog
        what='product'
        target={
          toDelete && {
            name: toDelete.name,
            question: DELETE_QUESTION,
            blocked: null,
            products: null,
            instead: { label: 'Hide product', onClick: () => void hideInstead(toDelete.id) }
          }
        }
        onDelete={async () => {
          await remove.mutateAsync(toDelete!.id);
          onDeleted?.();
        }}
        onClose={() => setToDelete(null)}
      />
    </>
  );

  return { show, hide: setToHide, remove: setToDelete, busy: activate.isPending, dialogs };
}
