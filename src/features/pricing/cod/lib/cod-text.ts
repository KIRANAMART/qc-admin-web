import { countOf } from '@/features/catalog-masters/shared/lib/format';
import { wholeRupees } from '../../settings/lib/text';
import type { CodChange, CodSetting } from '../../types';

type Cash = Pick<CodSetting, 'enabled' | 'max_order_paise'>;

export const DEFAULT_NAME = 'All cities';

export const isDefaultCod = ({ city_id: id }: Pick<CodSetting, 'city_id'>) => id === null;

/** The default is called "default" in the address, a city by its id. */
export const codKey = ({ city_id: id }: Pick<CodSetting, 'city_id'>) => id ?? 'default';

export const cityName = ({ city_name: name }: Pick<CodSetting, 'city_name'>) =>
  name ?? DEFAULT_NAME;

/** "on, up to ₹2,000" or "off". */
export const cashText = ({ enabled, max_order_paise: max }: Cash) =>
  enabled ? `on, up to ${wholeRupees(max)}` : 'off';

/** "5 stores", "Coming soon". */
export const cityHint = ({ city_live: live, stores }: CodSetting) =>
  live === false ? 'Coming soon' : countOf(stores ?? 0, 'store');

/** "Bengaluru: on, up to ₹2,000 → on, up to ₹3,000". */
export function codChangeTitle(change: CodChange): string {
  const { action, before, after } = change;
  const name = change.city_id === null ? 'Default' : cityName(change);
  if (action === 'removed') return `${name} back to the default: ${cashText(after)}`;
  return before === null
    ? `${name} set: ${cashText(after)}`
    : `${name}: ${cashText(before)} → ${cashText(after)}`;
}
