import { ProductPage } from '@/features/products/components/product-page';
import { productAbilities } from '@/features/products/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Product' };

// CAT-W2.3 product page. The address takes the number (PR-000482) or the id.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAccess('M04.1');
  const { id } = await params;
  return <ProductPage id={id} abilities={productAbilities(user)} />;
}
