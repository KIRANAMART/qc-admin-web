import { forbidden } from 'next/navigation';
import { catalogPermission } from '@/features/catalog-masters/shared/lib/permissions';
import { ProductFormPage } from '@/features/products/components/product-form-page';
import { productAbilities } from '@/features/products/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Edit product' };

// CAT-W2.2 edit: needs catalog.products.edit and the "All cities" scope. ?field= opens it there.
export default async function Page({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireAccess('M04.1');
  const abilities = productAbilities(user);
  if (!abilities.canEdit) {
    rememberNeededPermission(`${catalogPermission('products', 'edit')} (All cities scope)`);
    forbidden();
  }
  const [{ id }, { field }] = await Promise.all([params, searchParams]);
  return (
    <ProductFormPage
      mode={{ kind: 'edit', id, startAt: typeof field === 'string' ? field : null }}
      abilities={abilities}
    />
  );
}
