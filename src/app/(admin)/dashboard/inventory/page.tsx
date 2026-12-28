import { StockPage } from '@/features/inventory/stock/components/stock-page';
import { inventoryAbilities } from '@/features/inventory/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Stock' };

// M05.1 Stock (INV-W1.1). ?store= is the store code, ?adjust=, ?level= and ?reserved= open one product.
export default async function Page() {
  const user = await requireAccess('M05.1');
  return <StockPage abilities={inventoryAbilities(user)} />;
}
