import { SuppliersPage } from '@/features/inventory/suppliers/components/suppliers-page';
import { buyingAbilities } from '@/features/inventory/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Suppliers' };

// M05.10 Suppliers (INV-W2.1).
export default async function Page() {
  const user = await requireAccess('M05.10');
  return <SuppliersPage abilities={buyingAbilities(user)} />;
}
