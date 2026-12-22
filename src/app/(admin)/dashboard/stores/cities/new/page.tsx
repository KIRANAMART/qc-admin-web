import { forbidden } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { CityForm } from '@/features/cities/components/city-form';
import { CITY_PERMISSIONS, cityAbilities } from '@/features/cities/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Add city' };

// STR-W1.2 create: needs stores.cities.create and the "All cities" scope.
export default async function Page() {
  const user = await requireAccess('M06.1');
  const { canCreate, canEdit } = cityAbilities(user);
  if (!canCreate) {
    rememberNeededPermission(`${CITY_PERMISSIONS.create} (All cities scope)`);
    forbidden();
  }
  return (
    <PageContainer
      pageTitle='Add city'
      pageDescription='A new city starts as Coming soon. It can go live once a store is ready.'
    >
      <CityForm canEdit={canEdit} />
    </PageContainer>
  );
}
