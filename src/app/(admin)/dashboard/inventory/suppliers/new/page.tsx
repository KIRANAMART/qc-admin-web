import { forbidden } from 'next/navigation';
import { SupplierCreate } from '@/features/inventory/suppliers/components/supplier-create';
import {
  buyingAbilities,
  CREATE_SUPPLIER_PERMISSION
} from '@/features/inventory/shared/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Add supplier' };

// Add a supplier (INV-W2.1).
export default async function Page() {
  const abilities = buyingAbilities(await requireAccess('M05.10'));
  if (!abilities.canAddSuppliers) {
    rememberNeededPermission(CREATE_SUPPLIER_PERMISSION);
    forbidden();
  }
  return <SupplierCreate abilities={abilities} />;
}
