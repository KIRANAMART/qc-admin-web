import { VendorsView } from '@/features/vendors/components/vendors-view';
import { vendorAbilities } from '@/features/vendors/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Vendors' };

// M09.2 Vendors (VND-W2.1).
export default async function Page() {
  const user = await requireAccess('M09.2');
  return <VendorsView abilities={vendorAbilities(user)} />;
}
