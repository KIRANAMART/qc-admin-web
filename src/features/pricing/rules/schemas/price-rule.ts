import { z } from 'zod';
import type {
  PriceRuleLine,
  Rounding,
  RuleBody,
  RuleMethod,
  RuleScope,
  RuleTarget
} from '../../types';

/** Largest percentages the backend takes. */
export const MAX_PERCENT = { markup: 500, off_mrp: 90 } as const satisfies Record<
  RuleMethod,
  number
>;

export interface RuleInput {
  appliesTo: RuleTarget;
  /** The category or the brand; the name is for the button. */
  category: string;
  brand: { id: string; name: string } | null;
  /** "all", "city:<id>" or "store:<id>"; empty = not picked yet. */
  where: string;
  method: RuleMethod;
  /** As typed. */
  percent: string;
  rounding: Rounding;
}

/** "12.5" -> 12.5; null when it is no percentage of up to 2 decimals. */
export function readPercent(text: string): number | null {
  const plain = text.trim().replace(/\s*%$/, '');
  return /^\d{1,3}(\.\d{1,2})?$/.test(plain) ? Number(plain) : null;
}

/** Same rules as the backend's RuleRequest. */
export const ruleSchema = z
  .object({
    appliesTo: z.enum(['all', 'category', 'brand']),
    category: z.string(),
    brand: z.object({ id: z.string(), name: z.string() }).nullable(),
    where: z.string().min(1, 'Pick where the rule counts'),
    method: z.enum(['markup', 'off_mrp']),
    percent: z.string(),
    rounding: z.enum(['none', 'nearest', 'down', 'up', 'nine'])
  })
  .superRefine((input, check) => {
    const issue = (path: keyof RuleInput, message: string) =>
      check.addIssue({ code: 'custom', path: [path], message });
    if (input.appliesTo === 'category' && !input.category) issue('category', 'Pick a category');
    if (input.appliesTo === 'brand' && !input.brand) issue('brand', 'Pick a brand');
    const percent = readPercent(input.percent);
    const max = MAX_PERCENT[input.method];
    if (percent === null || percent > max) {
      issue('percent', `Enter 0 to ${max}, up to 2 decimals`);
    }
  });

export const emptyRule = (where: string, category: string | null): RuleInput => ({
  appliesTo: 'category',
  category: category ?? '',
  brand: null,
  where,
  method: 'markup',
  percent: '',
  rounding: 'nearest'
});

export const ruleToInput = (rule: PriceRuleLine): RuleInput => ({
  appliesTo: rule.applies_to,
  category: rule.applies_to === 'category' ? (rule.target_id ?? '') : '',
  brand:
    rule.applies_to === 'brand' && rule.target_id
      ? { id: rule.target_id, name: rule.target_name ?? 'Deleted brand' }
      : null,
  where: whereValue(rule.scope_type, rule.scope_id),
  method: rule.method,
  percent: String(rule.percent),
  rounding: rule.rounding
});

export const whereValue = (type: RuleScope, id: string | null) =>
  type === 'all' ? 'all' : `${type}:${id}`;

/** What the backend gets. A saved rule keeps its name and whether it is on. */
export function toRuleBody(input: RuleInput, saved?: PriceRuleLine): RuleBody {
  const [scope, scopeId] = input.where.split(':') as [RuleScope, string | undefined];
  return {
    ...(saved && { name: saved.name, active: saved.active }),
    applies_to: input.appliesTo,
    target_id:
      input.appliesTo === 'all'
        ? null
        : input.appliesTo === 'category'
          ? input.category
          : (input.brand?.id ?? null),
    scope_type: scope,
    scope_id: scopeId ?? null,
    method: input.method,
    percent: readPercent(input.percent) ?? 0,
    rounding: input.rounding
  };
}

/** A saved rule as it is, only on or off. */
export const switchedBody = (rule: PriceRuleLine, active: boolean): RuleBody => ({
  ...toRuleBody(ruleToInput(rule), rule),
  active
});

/** Backend field -> form field, for validation errors. */
export const RULE_FIELDS: Partial<Record<string, keyof RuleInput>> = {
  applies_to: 'appliesTo',
  scope_type: 'where',
  scope_id: 'where',
  method: 'method',
  percent: 'percent',
  rounding: 'rounding'
};
