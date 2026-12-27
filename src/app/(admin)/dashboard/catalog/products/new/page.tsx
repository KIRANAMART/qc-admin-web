import { forbidden } from 'next/navigation';
import { catalogPermission } from '@/features/catalog-masters/shared/lib/permissions';
import { ProductFormPage } from '@/features/products/components/product-form-page';
import { productAbilities } from '@/features/products/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Add product' };

// CAT-W2.2 add, and "Make a copy" with ?copy=: needs catalog.products.create and "All cities".
export default async function Page({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireAccess('M04.1');
  const abilities = productAbilities(user);
  if (!abilities.canCreate) {
    rememberNeededPermission(`${catalogPermission('products', 'create')} (All cities scope)`);
    forbidden();
  }
  const { copy } = await searchParams;
  return (
    <ProductFormPage
      mode={typeof copy === 'string' && copy ? { kind: 'copy', id: copy } : { kind: 'new' }}
      abilities={abilities}
    />
  );
}
