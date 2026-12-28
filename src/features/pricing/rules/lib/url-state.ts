import { parseAsString, parseAsStringLiteral } from 'nuqs';

/** `rule` or `limit` value of an empty panel. */
export const NEW = 'new';

export const RULE_TABS = ['rules', 'limits'] as const;

export const ruleUrlState = {
  tab: parseAsStringLiteral(RULE_TABS).withDefault('rules'),
  q: parseAsString.withDefault(''),
  where: parseAsString,
  status: parseAsStringLiteral(['on', 'off'] as const),
  /** The open panel: an id or NEW. */
  rule: parseAsString,
  limit: parseAsString,
  /** Filled in for a new rule, from "Add a price rule" in the price list. */
  category: parseAsString
};
