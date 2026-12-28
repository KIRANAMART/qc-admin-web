import { HistoryPage } from '@/features/pricing/history/components/history-page';
import { pricingAbilities } from '@/features/pricing/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Price history' };

// M07.6 Price history (PRC-W1.4). ?item=<pack size>&at=<store code> opens every price of one product.
export default async function Page() {
  const user = await requireAccess('M07.6');
  return <HistoryPage abilities={pricingAbilities(user)} />;
}
