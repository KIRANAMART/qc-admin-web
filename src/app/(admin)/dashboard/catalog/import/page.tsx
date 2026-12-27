import { FilesPage } from '@/features/catalog-import/components/files-page';
import { importAbilities } from '@/features/catalog-import/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Import and export' };

// M04.8 Bulk import and export (CAT-W3.4). ?panel=export opens the export.
export default async function Page() {
  const user = await requireAccess('M04.8');
  return <FilesPage abilities={importAbilities(user)} />;
}
