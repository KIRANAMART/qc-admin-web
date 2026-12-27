import { RequestsView } from '@/features/catalog-approvals/components/requests-view';
import { requestAbilities } from '@/features/catalog-approvals/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Product requests' };

// M04.6 Approval queue (CAT-W3.1).
export default async function Page() {
  const user = await requireAccess('M04.6');
  return <RequestsView abilities={requestAbilities(user)} />;
}
