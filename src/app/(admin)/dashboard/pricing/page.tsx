import { PricesPage } from '@/features/pricing/price-list/components/prices-page';
import { pricingAbilities } from '@/features/pricing/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Store price list' };

// M07.1 Store price list (PRC-W1.1). ?store= is the store code, ?set= opens the price of one pack size.
export default async function Page() {
  const user = await requireAccess('M07.1');
  return <PricesPage abilities={pricingAbilities(user)} />;
}
