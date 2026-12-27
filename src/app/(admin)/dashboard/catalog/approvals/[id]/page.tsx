import { RequestReview } from '@/features/catalog-approvals/components/request-review';
import { requestAbilities } from '@/features/catalog-approvals/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Product request' };

// CAT-W3.2 one request, by number or id. ?product= is the catalog product to compare with.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAccess('M04.6');
  const { id } = await params;
  return <RequestReview key={id} id={id} abilities={requestAbilities(user)} />;
}
