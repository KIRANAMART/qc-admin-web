import { RulesPage } from '@/features/pricing/rules/components/rules-page';
import { pricingAbilities } from '@/features/pricing/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Price rules' };

// M07.2 Price rules (PRC-W1.3). ?rule=new|<id> opens a rule, ?tab=limits the limits for vendors.
export default async function Page() {
  const user = await requireAccess('M07.2');
  return <RulesPage abilities={pricingAbilities(user)} />;
}
