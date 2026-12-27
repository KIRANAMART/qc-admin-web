import { forbidden } from 'next/navigation';
import { ApprovePage } from '@/features/catalog-approvals/components/approve-page';
import { DECIDE_PERMISSION, requestAbilities } from '@/features/catalog-approvals/lib/permissions';
import { productAbilities } from '@/features/products/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Finish and approve' };

// CAT-W3.3: the product form filled in from a request.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAccess('M04.6');
  if (!requestAbilities(user).canDecide) {
    rememberNeededPermission(`${DECIDE_PERMISSION} (All cities scope)`);
    forbidden();
  }
  const { id } = await params;
  return <ApprovePage key={id} id={id} abilities={productAbilities(user)} />;
}
