import { forbidden } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { BrandForm } from '@/features/catalog-masters/brands/components/brand-form';
import {
  catalogAbilities,
  catalogPermission
} from '@/features/catalog-masters/shared/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Add brand' };

// CAT-W1.2 add: needs catalog.brands.create and the "All cities" scope.
export default async function Page() {
  const user = await requireAccess('M04.3');
  const { canCreate, canEdit } = catalogAbilities(user, 'brands');
  if (!canCreate) {
    rememberNeededPermission(`${catalogPermission('brands', 'create')} (All cities scope)`);
    forbidden();
  }
  return (
    <PageContainer
      pageTitle='Add brand'
      pageDescription='Only the name is needed. Everything else has a safe default.'
    >
      <BrandForm canEdit={canEdit} />
    </PageContainer>
  );
}
