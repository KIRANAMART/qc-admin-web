import { describe, expect, it } from 'vitest';
import { attribute, sampleAttributes } from '../test-utils';
import { answerLabel, summary, usedInText, valuesText } from './lib/format';
import { filledValues, newValue, valuesProblem } from './lib/values';
import {
  attributeSchema,
  attributeToInput,
  emptyAttribute,
  toAttributeBody
} from './schemas/attribute';

const byCode = (code: string) => sampleAttributes.find((one) => one.code === code)!;

describe('attribute texts', () => {
  it.each([
    ['pack_size', 'Number with unit', 'All categories', 'g, kg, ml, l, piece, pack'],
    ['food_type', 'Choice', 'Food only', 'Veg, Non-veg'],
    ['shelf_life', 'Number in days', 'Food only', '1 to 1,825'],
    ['flavour', 'Choice', '1 category', 'Vanilla, Mango, Chocolate, Coffee'],
    ['fragrance', 'Choice', '1 category', 'Lemon, Rose, Pine and 3 more']
  ])('%s', (code, answer, usedIn, values) => {
    expect(answerLabel(byCode(code))).toBe(answer);
    expect(usedInText(byCode(code))).toBe(usedIn);
    expect(valuesText(byCode(code))).toBe(values);
  });
  it('counts built in and own', () =>
    expect(summary(sampleAttributes)).toBe('6 attributes: 4 built in, 2 your own'));
});

describe('values of a choice', () => {
  const list = (...labels: string[]) => labels.map(newValue);
  it('empty new lines do not count, spaces are tidied', () => {
    expect(filledValues(list(' Dark   chocolate ', '', ' ')).map(({ label }) => label)).toEqual([
      'Dark chocolate'
    ]);
  });
  it('finds what is wrong and which line', () => {
    expect(valuesProblem(list('Vanilla', 'Mango'))).toBeNull();
    const doubles = list('Vanilla', 'Mango', 'vanilla ');
    expect(valuesProblem(doubles)).toEqual({
      message: 'vanilla is there twice',
      keys: [doubles[2]!.key]
    });
    expect(valuesProblem(list('Vanilla', ''))!.message).toBe('Enter 2 to 100 values');
    const saved = attributeToInput(attribute()).values;
    expect(valuesProblem([{ ...saved[0]!, label: '' }, ...saved.slice(1)])).toEqual({
      message: 'A saved value needs a name',
      keys: ['v1']
    });
    expect(valuesProblem(list(...Array.from({ length: 101 }, (_, i) => `v${i}`)))!.message).toBe(
      'Enter 2 to 100 values'
    );
  });
});

describe('attribute schema and body', () => {
  const input = {
    ...emptyAttribute(),
    name: 'Organic',
    categoryIds: ['veg'],
    values: [newValue('A'), newValue('B')]
  };
  const problems = (change: object) =>
    attributeSchema.safeParse({ ...input, ...change }).error?.issues.map(({ path }) => path[0]) ??
    [];
  it('checks categories and values only where they count', () => {
    expect(problems({})).toEqual([]);
    expect(problems({ categoryIds: [], values: [] })).toEqual(['categoryIds', 'values']);
    expect(problems({ categoryIds: [], usedIn: 'all_categories' })).toEqual([]);
    expect(problems({ values: [], type: 'boolean' })).toEqual([]);
  });
  it('sends only what fits the kind; saved values keep their id', () => {
    expect(toAttributeBody({ ...input, type: 'boolean', usedIn: 'all_categories' })).toMatchObject({
      category_ids: [],
      values: []
    });
    const saved = attributeToInput(attribute());
    expect(
      toAttributeBody({ ...saved, values: [...saved.values.slice(0, 1), newValue('Rose')] }).values
    ).toEqual([{ id: 'v1', label: 'Vanilla' }, { label: 'Rose' }]);
  });
});
