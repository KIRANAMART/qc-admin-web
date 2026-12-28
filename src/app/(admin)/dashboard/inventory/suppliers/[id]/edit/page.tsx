import { forbidden } from 'next/navigation';
import { SupplierEdit } from '@/features/inventory/suppliers/components/supplier-edit';
import {
  buyingAbilities,
  EDIT_SUPPLIER_PERMISSION
} from '@/features/inventory/shared/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Edit supplier' };

// The same form as for a new one.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const abilities = buyingAbilities(await requireAccess('M05.10'));
  if (!abilities.canEditSuppliers) {
    rememberNeededPermission(EDIT_SUPPLIER_PERMISSION);
    forbidden();
  }
  const { id } = await params;
  return <SupplierEdit id={id} abilities={abilities} />;
}
