import { forbidden } from 'next/navigation';
import { VendorEdit } from '@/features/vendors/components/vendor-edit';
import { VENDOR_PERMISSIONS, vendorAbilities } from '@/features/vendors/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Edit vendor' };

// VND-W2.3 edit: needs partners.vendors.edit; a vendor outside the scope answers 404.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAccess('M09.2');
  if (!vendorAbilities(user).canEdit) {
    rememberNeededPermission(VENDOR_PERMISSIONS.edit);
    forbidden();
  }
  const { id } = await params;
  return <VendorEdit id={id} />;
}
