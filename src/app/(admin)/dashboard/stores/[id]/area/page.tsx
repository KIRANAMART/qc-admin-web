import { enabledReleases } from '@/config/features';
import { MapAdapterProvider } from '@/features/maps/components/map-adapter-provider';
import { mapConfig } from '@/features/maps/lib/provider';
import { ServiceAreaView } from '@/features/stores/components/service-area-view';
import { storeAbilities } from '@/features/stores/lib/permissions';
import { storeTabs } from '@/features/stores/lib/tabs';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Service area' };

// STR-W3.1 service area editor; without stores.area.edit it only shows the area.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAccess('M06.3');
  const { id } = await params;
  return (
    <MapAdapterProvider config={mapConfig()}>
      <ServiceAreaView
        id={id}
        abilities={storeAbilities(user)}
        tabs={storeTabs(user.permissions, enabledReleases())}
      />
    </MapAdapterProvider>
  );
}
