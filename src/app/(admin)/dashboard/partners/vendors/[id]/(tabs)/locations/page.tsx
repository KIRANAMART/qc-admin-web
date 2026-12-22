import { LocationsTab } from '@/features/vendors/components/locations-tab';
import { requireAccess } from '@/lib/rbac/guard';

// M09.3 Vendor locations.
export default async function Page() {
  await requireAccess('M09.3');
  return <LocationsTab />;
}
