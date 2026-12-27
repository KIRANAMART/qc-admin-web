import { forbidden } from 'next/navigation';
import { NewImportPage } from '@/features/catalog-import/components/new-import-page';
import { IMPORT_PERMISSION, importAbilities } from '@/features/catalog-import/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'New import' };

// CAT-W3.5 step 1: needs the import permission and what the product form needs.
export default async function Page() {
  const user = await requireAccess('M04.8');
  if (!importAbilities(user).canImport) {
    rememberNeededPermission(`${IMPORT_PERMISSION} (All cities scope)`);
    forbidden();
  }
  return <NewImportPage />;
}
