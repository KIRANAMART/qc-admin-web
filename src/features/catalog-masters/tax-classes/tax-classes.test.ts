import { describe, expect, it } from 'vitest';
import { taxClass } from '../test-utils';
import { formatHsn, searchText } from './lib/hsn';
import {
  emptyTaxClass,
  taxClassSchema,
  taxClassToInput,
  toTaxClassBody
} from './schemas/tax-class';

describe('HSN codes', () => {
  it.each([
    ['1905', '1905'],
    ['220210', '2202 10'],
    ['22021010', '2202 10 10']
  ])('%s is shown as %s', (code, shown) => expect(formatHsn(code)).toBe(shown));
  it('search takes spaces out of a code, not out of a name', () => {
    expect(searchText(' 2202 10 ')).toBe('220210');
    expect(searchText(' Toilet soap ')).toBe('Toilet soap');
  });
});

describe('tax class schema and body', () => {
  const problems = (input: object) =>
    taxClassSchema
      .safeParse({ ...emptyTaxClass, ...input })
      .error?.issues.map(({ path }) => path[0]) ?? [];
  it('nothing is picked in advance', () =>
    expect(problems({})).toEqual(['name', 'hsnCode', 'gstRate']));
  it.each(['19051', '190', '19O5', '190512345'])('refuses the code %s', (hsnCode) =>
    expect(problems({ name: 'Bread', gstRate: '0', hsnCode })).toEqual(['hsnCode'])
  );
  it('sends a plain code and no empty note', () => {
    const input = taxClassToInput(taxClass({ hsn_code: '220210', gst_rate: 0 }));
    expect(input).toMatchObject({ hsnCode: '2202 10', gstRate: '0', note: '' });
    expect(taxClassSchema.safeParse(input).success).toBe(true);
    expect(toTaxClassBody(input)).toEqual({
      name: 'Biscuits',
      hsn_code: '220210',
      gst_rate: 0,
      note: null
    });
  });
});
