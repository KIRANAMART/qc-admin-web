import { forbidden } from 'next/navigation';
import { CategoryCreate } from '@/features/catalog-masters/categories/components/category-create';
import {
  catalogAbilities,
  catalogPermission
} from '@/features/catalog-masters/shared/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Add category' };

// CAT-W1.1 add: needs catalog.categories.create and the "All cities" scope. ?parent=<id> comes from
// "Add sub-category".
export default async function Page({
  searchParams
}: {
  searchParams: Promise<{ parent?: string | string[] }>;
}) {
  const user = await requireAccess('M04.2');
  const { canCreate, canEdit } = catalogAbilities(user, 'categories');
  if (!canCreate) {
    rememberNeededPermission(`${catalogPermission('categories', 'create')} (All cities scope)`);
    forbidden();
  }
  const { parent } = await searchParams;
  return (
    <CategoryCreate parentId={typeof parent === 'string' ? parent : undefined} canEdit={canEdit} />
  );
}
