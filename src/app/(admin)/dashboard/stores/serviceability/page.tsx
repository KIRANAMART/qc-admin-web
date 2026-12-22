import { ModulePlaceholder } from '@/components/module-placeholder';
import { requireAccess } from '@/lib/rbac/guard';
import { entryByCode } from '@/lib/rbac/access';

// M06.7 is not built yet. Its placeholder needs its own page, because stores/[id] would
// otherwise take "serviceability" for a store id.
export default async function Page() {
  await requireAccess('M06.7');
  return <ModulePlaceholder moduleTitle='Stores' entry={entryByCode('M06.7')!} />;
}
