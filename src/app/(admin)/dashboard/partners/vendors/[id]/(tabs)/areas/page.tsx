import { AreasTab } from '@/features/vendors/components/areas-tab';
import { requireAccess } from '@/lib/rbac/guard';

// Delivery areas belong to the locations, so the same permission.
export default async function Page() {
  await requireAccess('M09.3');
  return <AreasTab />;
}
