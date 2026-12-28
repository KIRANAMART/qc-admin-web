import { forbidden } from 'next/navigation';
import { FilePage } from '@/features/pricing/price-files/components/file-page';
import { pricingAbilities, SET_PRICE_PERMISSION } from '@/features/pricing/shared/lib/permissions';
import { rememberNeededPermission, requireAccess } from '@/lib/rbac/guard';

export const metadata = { title: 'Price file' };

// PRC-W1.2 one price file, by number or id: check, save, result.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAccess('M07.1');
  const abilities = pricingAbilities(user);
  if (!abilities.canSetPrices) {
    rememberNeededPermission(SET_PRICE_PERMISSION);
    forbidden();
  }
  const { id } = await params;
  return <FilePage key={id} id={id} abilities={abilities} />;
}
