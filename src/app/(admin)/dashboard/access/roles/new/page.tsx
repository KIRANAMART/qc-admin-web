import { forbidden } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { RoleCreate } from '@/features/roles/components/role-create';
import { ROLE_PERMISSIONS } from '@/features/roles/lib/permissions';
import { toViewer } from '@/features/staff-users/lib/viewer';
import { can } from '@/lib/rbac/can';
import { requireAccess, rememberNeededPermission } from '@/lib/rbac/guard';

export const metadata = { title: 'New role' };

// IAM-W3.2 new role (needs access.roles.create); ?from=<id> duplicates a role.
export default async function Page({
  searchParams
}: {
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const user = await requireAccess('M11.2');
  if (!can(user.permissions, ROLE_PERMISSIONS.create)) {
    rememberNeededPermission(ROLE_PERMISSIONS.create);
    forbidden();
  }
  const { from } = await searchParams;
  return (
    <PageContainer
      pageTitle='New role'
      pageDescription='Name, widest scope and what the role can do.'
    >
      <RoleCreate viewer={toViewer(user)} fromId={typeof from === 'string' ? from : null} />
    </PageContainer>
  );
}
