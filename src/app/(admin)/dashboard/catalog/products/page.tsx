import { ProductsView } from '@/features/products/components/products-view';
import { productAbilities } from '@/features/products/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Products' };

// M04.1 Products (CAT-W2.1).
export default async function Page() {
  const user = await requireAccess('M04.1');
  return <ProductsView abilities={productAbilities(user)} />;
}
