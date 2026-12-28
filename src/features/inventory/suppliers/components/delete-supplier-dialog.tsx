'use client';

import { DeleteDialog } from '@/features/catalog-masters/shared/components/delete-dialog';
import type { Supplier } from '../../types';
import { useDeleteSupplier } from '../api/use-delete-supplier';

/** The backend knows whether there was ever an order; then it offers to switch the supplier off. */
export function DeleteSupplierDialog({
  supplier,
  onSwitchOff,
  onClose
}: {
  supplier: Supplier;
  onSwitchOff: () => void;
  onClose: () => void;
}) {
  const remove = useDeleteSupplier();
  return (
    <DeleteDialog
      what='supplier'
      target={{
        name: supplier.name,
        question: 'Only a supplier that never had an order can be deleted. This can’t be undone.',
        blocked: null,
        products: null,
        instead: supplier.active ? { label: 'Switch off', onClick: onSwitchOff } : undefined
      }}
      onDelete={() => remove.mutateAsync(supplier.id)}
      onClose={onClose}
    />
  );
}
