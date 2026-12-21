import Link from 'next/link';
import { buttonVariants } from '@kiranamart/ui-web';
import PageContainer from '@/components/layout/page-container';
import { RolesTable } from '@/features/roles/components/roles-table';
import { ROLES_PATH } from '@/features/roles/lib/paths';
import { roleAbilities } from '@/features/roles/lib/permissions';
import { toViewer } from '@/features/staff-users/lib/viewer';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Roles' };

// M11.2 Roles list (IAM-W3.1).
export default async function Page() {
  const user = await requireAccess('M11.2');
  const { canCreate } = roleAbilities(user.permissions);
  return (
    <PageContainer
      pageTitle='Roles'
      pageDescription='What each staff role can do, and the widest scope it can be given.'
      pageHeaderAction={
        canCreate ? (
          <Link href={`${ROLES_PATH}/new`} className={buttonVariants()}>
            + New role
          </Link>
        ) : undefined
      }
    >
      <RolesTable viewer={toViewer(user)} />
    </PageContainer>
  );
}
