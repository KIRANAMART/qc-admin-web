import PageContainer from '@/components/layout/page-container';
import { RoleEditor } from '@/features/roles/components/role-editor';
import { toViewer } from '@/features/staff-users/lib/viewer';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Role' };

// M11.3 Permissions matrix: edit a custom role, read a system role (IAM-W3.2).
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAccess('M11.3');
  const { id } = await params;
  return (
    <PageContainer pageTitle='Role' pageDescription='Permissions matrix and scope level.'>
      <RoleEditor id={id} viewer={toViewer(user)} />
    </PageContainer>
  );
}
