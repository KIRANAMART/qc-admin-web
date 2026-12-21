import { forbidden } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { StaffUserForm } from '@/features/staff-users/components/staff-user-form';
import { STAFF_USER_PERMISSIONS } from '@/features/staff-users/lib/permissions';
import { toViewer } from '@/features/staff-users/lib/viewer';
import { can } from '@/lib/rbac/can';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Add staff user' };

// IAM-W2.2 create (needs access.users.create on top of the page permission).
export default async function Page() {
  const user = await requireAccess('M11.1');
  if (!can(user.permissions, STAFF_USER_PERMISSIONS.create)) {
    rememberNeededPermission(STAFF_USER_PERMISSIONS.create);
    forbidden();
  }
  return (
    <PageContainer
      pageTitle='Add staff user'
      pageDescription='They get an email with a link to set their password (valid 48 hours).'
    >
      <StaffUserForm viewer={toViewer(user)} />
    </PageContainer>
  );
}
