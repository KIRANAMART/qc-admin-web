import { formatDate } from '@/features/vendor-applications/lib/dates';
import type { Supplier, SupplyGroup } from '../../types';

export const SUPPLY_GROUPS = [
  'food',
  'medicines',
  'other'
] as const satisfies readonly SupplyGroup[];

export const SELLS_LABELS: Record<SupplyGroup, string> = {
  food: 'Food',
  medicines: 'Medicines',
  other: 'Other goods'
};

/** "Food, other goods". */
export const sellsText = (groups: SupplyGroup[]) =>
  groups
    .map((group, i) => (i === 0 ? SELLS_LABELS[group] : SELLS_LABELS[group].toLowerCase()))
    .join(', ');

export const PAYMENT_DAYS = [0, 7, 15, 30, 45] as const;

export const paymentText = (days: number) => (days === 0 ? 'On delivery' : `${days} days`);

/** "Delivers in 2 days, we pay after 15 days". */
export function termsText({
  lead_days: lead,
  payment_days: pay
}: Pick<Supplier, 'lead_days' | 'payment_days'>) {
  const delivers =
    lead === 0
      ? 'Delivers on the same day'
      : `Delivers in ${lead === 1 ? '1 day' : `${lead} days`}`;
  return `${delivers}, we pay ${pay === 0 ? 'on delivery' : `after ${pay} days`}`;
}

export type Licence = NonNullable<Supplier['fssai']>;

export const licenceText = ({ number, until }: Licence) => `${number}, until ${formatDate(until)}`;

/** Its papers that need attention, the ended ones first. */
export function licenceProblems({
  fssai,
  drug_licence: drug
}: Pick<Supplier, 'fssai' | 'drug_licence'>) {
  const all = [
    { name: 'FSSAI', long: 'FSSAI licence', goods: 'food', licence: fssai },
    { name: 'Drug licence', long: 'drug licence', goods: 'medicines', licence: drug }
  ];
  return all
    .flatMap(({ licence, ...rest }) =>
      licence && licence.state !== 'valid'
        ? [{ ...rest, ended: licence.state === 'ended', until: licence.until }]
        : []
    )
    .toSorted((a, b) => Number(b.ended) - Number(a.ended));
}

/** "+919845000102" is dialled, "98450 00102" is read. */
export const phoneText = (phone: string) => phone.replace(/^\+91(\d{5})(\d{5})$/, '$1 $2');
