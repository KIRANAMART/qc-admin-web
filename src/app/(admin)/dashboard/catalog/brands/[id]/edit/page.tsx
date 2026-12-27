import { forbidden } from 'next/navigation';
import { BrandEdit } from '@/features/catalog-masters/brands/components/brand-edit';
import {
  catalogAbilities,
  catalogPermission
} from '@/features/catalog-masters/shared/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Edit brand' };

// CAT-W1.2 edit: needs catalog.brands.edit and the "All cities" scope.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAccess('M04.3');
  const { canEdit, canViewHistory } = catalogAbilities(user, 'brands');
  if (!canEdit) {
    rememberNeededPermission(`${catalogPermission('brands', 'edit')} (All cities scope)`);
    forbidden();
  }
  const { id } = await params;
  return <BrandEdit id={id} canViewHistory={canViewHistory} />;
}
