import { Badge } from '@kiranamart/ui-web';
import type { StorePrice } from '../../types';
import { setBy } from '../lib/price-text';

export function SetByBadge({
  price
}: {
  price: Pick<StorePrice, 'set_by' | 'by_rule' | 'price_paise'>;
}) {
  const { label, tone } = setBy(price);
  return <Badge variant={tone}>{label}</Badge>;
}
