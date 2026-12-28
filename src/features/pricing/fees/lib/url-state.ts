import { parseAsBoolean, parseAsString, parseAsStringLiteral } from 'nuqs';

export const FEE_TABS = ['delivery', 'charges', 'cod'] as const;
export type FeeTab = (typeof FEE_TABS)[number];

export const feesUrlState = {
  tab: parseAsStringLiteral(FEE_TABS).withDefault('delivery'),
  /** Code of a city or store; none = all cities. */
  place: parseAsString,
  /** The open panel of the cash tab: "default" or the id of a city. */
  edit: parseAsString,
  /** The change history of the open tab. */
  history: parseAsBoolean.withDefault(false)
};
