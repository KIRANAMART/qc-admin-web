import { forbidden } from 'next/navigation';
import { MapAdapterProvider } from '@/features/maps/components/map-adapter-provider';
import { mapProviderName } from '@/features/maps/lib/provider';
import { StoreEdit } from '@/features/stores/components/store-edit';
import { STORE_PERMISSIONS, storeAbilities } from '@/features/stores/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Edit store' };

// STR-W2.2 edit: needs stores.list.edit; a store outside the scope answers 404.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAccess('M06.2');
  const { canEdit, canListCities } = storeAbilities(user);
  if (!canEdit) {
    rememberNeededPermission(STORE_PERMISSIONS.edit);
    forbidden();
  }
  const { id } = await params;
  return (
    <MapAdapterProvider provider={mapProviderName()}>
      <StoreEdit id={id} canListCities={canListCities} />
    </MapAdapterProvider>
  );
}
