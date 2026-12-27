import { TaxClassesView } from '@/features/catalog-masters/tax-classes/components/tax-classes-view';
import { catalogAbilities } from '@/features/catalog-masters/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Tax and HSN' };

// M04.5 Tax and HSN (CAT-W1.4); ?class=<id> opens the panel.
export default async function Page() {
  const user = await requireAccess('M04.5');
  return <TaxClassesView abilities={catalogAbilities(user, 'tax')} />;
}
