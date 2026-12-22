import { forbidden } from 'next/navigation';
import { cityAbilities } from '@/features/cities/lib/permissions';
import { MapAdapterProvider } from '@/features/maps/components/map-adapter-provider';
import { mapProviderName } from '@/features/maps/lib/provider';
import { StoreCreate } from '@/features/stores/components/store-create';
import { STORE_PERMISSIONS, storeAbilities } from '@/features/stores/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Add store' };

// STR-W2.2 create: needs stores.list.create and a whole city in scope.
export default async function Page() {
  const user = await requireAccess('M06.2');
  const { canCreate, allCities } = storeAbilities(user);
  if (!canCreate) {
    rememberNeededPermission(`${STORE_PERMISSIONS.create} (city scope)`);
    forbidden();
  }
  return (
    <MapAdapterProvider provider={mapProviderName()}>
      <StoreCreate allCities={allCities} canAddCity={cityAbilities(user).canCreate} />
    </MapAdapterProvider>
  );
}
