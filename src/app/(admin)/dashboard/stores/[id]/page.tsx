import { enabledReleases } from '@/config/features';
import { MapAdapterProvider } from '@/features/maps/components/map-adapter-provider';
import { mapProviderName } from '@/features/maps/lib/provider';
import { StoreDetail } from '@/features/stores/components/store-detail';
import { storeAbilities } from '@/features/stores/lib/permissions';
import { storeTabs } from '@/features/stores/lib/tabs';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Dark store' };

// STR-W2.3 store page; a store outside the scope answers 404.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAccess('M06.2');
  const { id } = await params;
  return (
    <MapAdapterProvider provider={mapProviderName()}>
      <StoreDetail
        id={id}
        abilities={storeAbilities(user)}
        tabs={storeTabs(user.permissions, enabledReleases())}
      />
    </MapAdapterProvider>
  );
}
