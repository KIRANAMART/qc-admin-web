import { AttributesView } from '@/features/catalog-masters/attributes/components/attributes-view';
import { catalogAbilities } from '@/features/catalog-masters/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Attributes' };

// M04.4 Attributes and Variants (CAT-W1.3); ?attribute=<code> opens the panel.
export default async function Page() {
  const user = await requireAccess('M04.4');
  return <AttributesView abilities={catalogAbilities(user, 'attributes')} />;
}
