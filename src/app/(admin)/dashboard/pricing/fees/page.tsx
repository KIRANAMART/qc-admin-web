import { FeesPage } from '@/features/pricing/fees/components/fees-page';
import { requireAccess } from '@/lib/rbac/guard';
import { can } from '@/lib/rbac/can';

export const metadata = { title: 'Fees' };

// M07.3 Fees (PRC-W2.1, 2.2, 2.4). ?tab=charges|cod, ?place=<code>. The backend says per place who may change it.
export default async function Page() {
  const user = await requireAccess('M07.3');
  return <FeesPage canViewCities={can(user.permissions, 'stores.cities')} />;
}
