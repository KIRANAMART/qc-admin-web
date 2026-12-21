import PageContainer from '@/components/layout/page-container';
import { StaffUserDetail } from '@/features/staff-users/components/staff-user-detail';
import { toViewer } from '@/features/staff-users/lib/viewer';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Staff user' };

// IAM-W2.3 detail + deactivate / reactivate.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAccess('M11.1');
  const { id } = await params;
  return (
    <PageContainer pageTitle='Staff user' pageDescription='Profile, roles, scope and sign-in.'>
      <StaffUserDetail id={id} viewer={toViewer(user)} />
    </PageContainer>
  );
}
