import { forbidden } from 'next/navigation';
import { NewFilePage } from '@/features/pricing/price-files/components/new-file-page';
import { pricingAbilities, SET_PRICE_PERMISSION } from '@/features/pricing/shared/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Upload a price file' };

// PRC-W1.2 step 1: only for who may set prices.
export default async function Page() {
  const user = await requireAccess('M07.1');
  if (!pricingAbilities(user).canSetPrices) {
    rememberNeededPermission(SET_PRICE_PERMISSION);
    forbidden();
  }
  return <NewFilePage />;
}
