import { FilesPage } from '@/features/pricing/price-files/components/files-page';
import { pricingAbilities } from '@/features/pricing/shared/lib/permissions';
import { requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Change prices with a file' };

// Part of M07.1 (PRC-W1.2). Who may only look can download the prices.
export default async function Page() {
  const user = await requireAccess('M07.1');
  return <FilesPage abilities={pricingAbilities(user)} />;
}
