import { z } from 'zod';
import type { components } from '@kiranamart/api-admin';
import { CATALOG_STATUSES } from '../../shared/lib/format';
import { catalogName } from '../../shared/lib/name-rule';
import type { CatalogStatus } from '../../shared/types';
import { filledValues, newValue, valuesProblem, type ValueInput } from '../lib/values';
import type { Attribute, AttributeOwner, OwnAttributeType } from '../types';

export const OWN_TYPES = [
  'choice',
  'number',
  'boolean',
  'text'
] as const satisfies readonly OwnAttributeType[];

/** CAT-W1.3 add / edit attribute, one schema for both (same rules as the backend). */
export const attributeSchema = z
  .object({
    name: catalogName(40),
    type: z.enum(OWN_TYPES),
    belongsTo: z.enum(['product', 'pack_size']),
    usedIn: z.enum(['all_categories', 'main_categories']),
    categoryIds: z.array(z.string()),
    values: z.custom<ValueInput[]>(),
    required: z.boolean(),
    status: z.enum(CATALOG_STATUSES)
  })
  .superRefine((input, context) => {
    if (input.usedIn === 'main_categories' && input.categoryIds.length === 0) {
      context.addIssue({
        code: 'custom',
        path: ['categoryIds'],
        message: 'Pick at least one category'
      });
    }
    const problem = input.type === 'choice' ? valuesProblem(input.values) : null;
    if (problem) {
      context.addIssue({ code: 'custom', path: ['values'], message: problem.message });
    }
  });

export interface AttributeInput {
  name: string;
  type: OwnAttributeType;
  belongsTo: AttributeOwner;
  usedIn: 'all_categories' | 'main_categories';
  /** Main categories; only sent with "Only some". */
  categoryIds: string[];
  /** Only sent for a choice. */
  values: ValueInput[];
  required: boolean;
  /** Changed with Hide / Show in the list, not in the form. */
  status: CatalogStatus;
}

export const emptyAttribute = (): AttributeInput => ({
  name: '',
  type: 'choice',
  belongsTo: 'product',
  usedIn: 'main_categories',
  categoryIds: [],
  values: [newValue(), newValue()],
  required: false,
  status: 'active'
});

/** Own attributes only: built in ones have kinds of answers and places the form doesn't know. */
export const attributeToInput = (attribute: Attribute): AttributeInput => ({
  name: attribute.name,
  type: attribute.type === 'measure' ? 'choice' : attribute.type,
  belongsTo: attribute.belongs_to,
  usedIn: attribute.used_in === 'all_categories' ? 'all_categories' : 'main_categories',
  categoryIds: attribute.categories.map(({ id }) => id),
  values: attribute.values.map(({ id, label, products }) => ({ key: id, id, label, products })),
  required: attribute.required,
  status: attribute.status
});

export const toAttributeBody = (
  input: AttributeInput
): components['schemas']['CreateAttributeRequest'] => ({
  name: input.name.trim(),
  type: input.type,
  belongs_to: input.belongsTo,
  used_in: input.usedIn,
  category_ids: input.usedIn === 'main_categories' ? input.categoryIds : [],
  values:
    input.type === 'choice'
      ? filledValues(input.values).map(({ id, label }) => (id ? { id, label } : { label }))
      : [],
  required: input.required,
  status: input.status
});

/** Backend field names -> form field names, for validation errors. */
export const SERVER_FIELDS: Partial<Record<string, keyof AttributeInput>> = {
  name: 'name',
  type: 'type',
  belongs_to: 'belongsTo',
  used_in: 'usedIn',
  category_ids: 'categoryIds',
  values: 'values',
  required: 'required'
};
