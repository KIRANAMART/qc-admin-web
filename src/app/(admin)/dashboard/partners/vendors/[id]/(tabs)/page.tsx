import { ProfileTab } from '@/features/vendors/components/profile-tab';
import { requireAccess } from '@/lib/rbac/guard';

// Vendor page, Profile tab.
export default async function Page() {
  await requireAccess('M09.2');
  return <ProfileTab />;
}
