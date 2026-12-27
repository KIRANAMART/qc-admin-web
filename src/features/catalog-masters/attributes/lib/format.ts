import { countOf } from '../../shared/lib/format';
import type { Attribute, AttributeOwner, AttributeType } from '../types';

export const TYPE_LABELS: Record<AttributeType, string> = {
  choice: 'Choice',
  number: 'Number',
  boolean: 'Yes or no',
  text: 'Text',
  measure: 'Number with unit'
};

export const OWNER_LABELS: Record<AttributeOwner, string> = {
  product: 'The product',
  pack_size: 'Each pack size'
};

/** "Choice", "Number in days". */
export const answerLabel = ({ type, unit }: Pick<Attribute, 'type' | 'unit'>) =>
  type === 'number' && unit ? `Number in ${unit}` : TYPE_LABELS[type];

const SHOWN_VALUES = 3;

const number = (value: number) => value.toLocaleString('en-IN');

/** "Vanilla, Mango, Chocolate and 11 more", "1 to 1,825". */
export function valuesText(attribute: Attribute): string {
  const { type, min_value: min, max_value: max } = attribute;
  switch (type) {
    case 'boolean':
      return 'Yes, No';
    case 'text':
      return 'Up to 60 letters';
    case 'number':
      return min !== null && max !== null ? `${number(min)} to ${number(max)}` : 'Any number';
    case 'measure':
      return attribute.values.map(({ label }) => label).join(', ');
    case 'choice': {
      const labels = attribute.values.map(({ label }) => label);
      const more = labels.length - SHOWN_VALUES;
      // "and 1 more" is as long as the value itself.
      if (more <= 1) return labels.join(', ');
      return `${labels.slice(0, SHOWN_VALUES).join(', ')} and ${more} more`;
    }
  }
}

/** "All categories", "Food only", "2 categories". */
export function usedInText({ used_in: usedIn, categories }: Attribute): string {
  if (usedIn === 'all_categories') return 'All categories';
  return usedIn === 'food_only'
    ? 'Food only'
    : countOf(categories.length, 'category', 'categories');
}

/** "8 attributes: 5 built in, 3 your own". */
export function summary(attributes: Attribute[]): string {
  const builtIn = attributes.filter((attribute) => attribute.built_in).length;
  return `${countOf(attributes.length, 'attribute')}: ${builtIn} built in, ${attributes.length - builtIn} your own`;
}

/** Asked before hiding an attribute that products answered. */
export const hideText = ({ products }: Pick<Attribute, 'products'>) =>
  `It leaves the product form and the shop. The answers of ${countOf(products, 'product')} are kept, so you can show it again at any time.`;
