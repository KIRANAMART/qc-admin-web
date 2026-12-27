import { forbidden } from 'next/navigation';
import { CategoryEdit } from '@/features/catalog-masters/categories/components/category-edit';
import {
  catalogAbilities,
  catalogPermission
} from '@/features/catalog-masters/shared/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Edit category' };

// CAT-W1.1 edit: needs catalog.categories.edit and the "All cities" scope.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAccess('M04.2');
  const { canEdit, canViewHistory } = catalogAbilities(user, 'categories');
  if (!canEdit) {
    rememberNeededPermission(`${catalogPermission('categories', 'edit')} (All cities scope)`);
    forbidden();
  }
  const { id } = await params;
  return <CategoryEdit id={id} canViewHistory={canViewHistory} />;
}
