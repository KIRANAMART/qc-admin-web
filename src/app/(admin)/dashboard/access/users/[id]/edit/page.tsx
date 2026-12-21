import { forbidden } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { StaffUserEdit } from '@/features/staff-users/components/staff-user-edit';
import { STAFF_USER_PERMISSIONS } from '@/features/staff-users/lib/permissions';
import { toViewer } from '@/features/staff-users/lib/viewer';
import { can } from '@/lib/rbac/can';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Edit staff user' };

// IAM-W2.2 edit (needs access.users.edit).
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAccess('M11.1');
  if (!can(user.permissions, STAFF_USER_PERMISSIONS.edit)) {
    rememberNeededPermission(STAFF_USER_PERMISSIONS.edit);
    forbidden();
  }
  const { id } = await params;
  return (
    <PageContainer pageTitle='Edit staff user' pageDescription='Profile and roles.'>
      <StaffUserEdit id={id} viewer={toViewer(user)} />
    </PageContainer>
  );
}
