import PageContainer from '@/components/layout/page-container';
import { AuditLogView } from '@/features/audit-log/components/audit-log-view';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Audit log' };

// M11.6 Audit log (IAM-W4.1 list + W4.2 entry drawer via ?entry=<id>).
export default async function Page() {
  const user = await requireAccess('M11.6');
  return (
    <PageContainer
      pageTitle='Audit log'
      pageDescription='Who changed what, when and from where. Entries are kept as written and never edited.'
    >
      <AuditLogView
        viewer={{ isSuperAdmin: user.role === 'super_admin', permissions: user.permissions }}
      />
    </PageContainer>
  );
}
