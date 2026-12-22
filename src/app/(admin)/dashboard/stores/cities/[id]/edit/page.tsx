import { forbidden } from 'next/navigation';
import { CityEdit } from '@/features/cities/components/city-edit';
import { CITY_PERMISSIONS, cityAbilities } from '@/features/cities/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Edit city' };

// STR-W1.2 edit: needs stores.cities.edit; a city outside the scope answers 404.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAccess('M06.1');
  if (!cityAbilities(user).canEdit) {
    rememberNeededPermission(CITY_PERMISSIONS.edit);
    forbidden();
  }
  const { id } = await params;
  return <CityEdit id={id} />;
}
