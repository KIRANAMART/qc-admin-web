import { StoresView } from '@/features/stores/components/stores-view';
import { storeAbilities } from '@/features/stores/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Dark stores' };

// M06.2 Dark stores list (STR-W2.1).
export default async function Page() {
  const user = await requireAccess('M06.2');
  return <StoresView abilities={storeAbilities(user)} />;
}
