import { SupplierPage } from '@/features/inventory/suppliers/components/supplier-page';
import { buyingAbilities } from '@/features/inventory/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Supplier' };

// One supplier (INV-W2.1), by id.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAccess('M05.10');
  const { id } = await params;
  return <SupplierPage id={id} abilities={buyingAbilities(user)} />;
}
