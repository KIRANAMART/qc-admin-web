import { StaffTab } from '@/features/vendors/components/staff-tab';
import { requireAccess } from '@/lib/rbac/guard';

// Vendor page, Staff tab.
export default async function Page() {
  await requireAccess('M09.2');
  return <StaffTab />;
}
