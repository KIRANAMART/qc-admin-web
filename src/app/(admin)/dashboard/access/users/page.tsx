import Link from 'next/link';
import { buttonVariants } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { StaffUsersTable } from '@/features/staff-users/components/staff-users-table';
import { staffUserAbilities } from '@/features/staff-users/lib/permissions';
import { toViewer } from '@/features/staff-users/lib/viewer';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Staff users' };

// M11.1 Staff users list (IAM-W2.1).
export default async function Page() {
  const user = await requireAccess('M11.1');
  const { canCreate } = staffUserAbilities(user.permissions);
  return (
    <PageContainer
      pageTitle='Staff users'
      pageDescription='People who can sign in to the admin portal, their roles and where they work.'
      pageHeaderAction={
        canCreate ? (
          <Link href='/dashboard/access/users/new' className={buttonVariants()}>
            + Add staff user
          </Link>
        ) : undefined
      }
    >
      <StaffUsersTable viewer={toViewer(user)} />
    </PageContainer>
  );
}
