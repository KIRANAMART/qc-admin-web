import { enabledReleases } from '@/config/features';
import { StoreTimingsView } from '@/features/stores/components/store-timings-view';
import { storeAbilities } from '@/features/stores/lib/permissions';
import { storeTabs } from '@/features/stores/lib/tabs';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Store timings' };

// STR-W3.2 opening hours and holiday closures; without stores.timings.edit they are plain text.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAccess('M06.4');
  const { id } = await params;
  return (
    <StoreTimingsView
      id={id}
      abilities={storeAbilities(user)}
      tabs={storeTabs(user.permissions, enabledReleases())}
    />
  );
}
