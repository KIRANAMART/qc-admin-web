import { afterEach, describe, expect, it, vi } from 'vitest';
import { offText, percentOff } from './shared/lib/percent-off';
import { newRuleHref, priceHistoryHref, pricesHref } from './shared/lib/paths';
import { pricingAbilities } from './shared/lib/permissions';
import { optionalRupees, readRupees, rupees } from './shared/schemas/rupees';
import { setPriceSchema, toSetPriceBody, toSetPriceInput } from './price-list/schemas/set-price';
import { changesText, costText, isUnusual, moveText, setBy } from './price-list/lib/price-text';
import { undoSteps } from './price-list/lib/undo';
import { ruleSchema, ruleToInput, switchedBody, toRuleBody } from './rules/schemas/price-rule';
import { givenUpText, previewLines, priceText, ruleTitle } from './rules/lib/rule-text';
import { limitSchema } from './limits/schemas/limit';
import { changedBy, moveOf } from './history/lib/change-text';
import { daysOf } from './history/lib/url-state';
import { columnsProblem } from './price-files/lib/columns';
import { currentStep, fileMessage, fileResult, isCheckTooOld } from './price-files/lib/file-state';
import { uploadPriceFile } from './price-files/server/upload-price-file';
import {
  dwarka,
  fileCounts,
  packSize,
  priceChange,
  priceFile,
  priceRule,
  rulePreview,
  storePrice,
  whitefield
} from './test-utils';

const messages = (result: { error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  Object.fromEntries((result.error?.issues ?? []).map((i) => [i.path.join('.'), i.message]));

describe('rupees (the only place where rupees become paise)', () => {
  it('reads typed amounts without rounding errors', () => {
    expect(readRupees('32.50')).toBe(3250);
    expect(readRupees(' 1.1 ')).toBe(110);
    expect(readRupees('19.99')).toBe(1999);
    expect(readRupees('1234')).toBe(123400);
    expect(readRupees('1,234.50')).toBe(123450);
  });

  it('refuses what is no price', () => {
    for (const text of ['', '0', '-5', '12.345', '39,50', 'abc']) {
      expect(readRupees(text), text).toBeNull();
      expect(rupees.safeParse(text).success, text).toBe(false);
    }
    expect(optionalRupees().safeParse('').success).toBe(true);
    expect(optionalRupees().safeParse('0').success).toBe(false);
  });
});

describe('set price', () => {
  const size = packSize();
  const here = storePrice();
  const all = [here, storePrice({ version: 2 }, whitefield), storePrice({}, dwarka)];
  const input = (change = {}) => ({ ...toSetPriceInput(size, here), ...change });
  const check = (change: object, of = size, now = here) =>
    messages(setPriceSchema(of, now).safeParse({ ...toSetPriceInput(of, now), ...change }));

  it('shows paise as rupees', () => {
    expect(input()).toMatchObject({ price: '33.00', cost: '28.00', where: 'this' });
  });

  it('never allows a price above the MRP or below what the brand allows', () => {
    expect(check({ price: '35.00' })).toEqual({});
    expect(check({ price: '35.01' }).price).toMatch(/More than the MRP of ₹35.00/);
    const limited = packSize({ price_rule: 'max_discount', max_discount_percent: 20 });
    const now = storePrice({ lowest_price_paise: 2800 });
    expect(check({ price: '27.99' }, limited, now).price).toMatch(
      /Britannia allows at most 20% off. The lowest price is ₹28.00/
    );
  });

  it('asks for a store, and for a price unless only the buying cost is new', () => {
    expect(check({ where: 'choose' }).stores).toBe('Choose at least one store');
    expect(check({ price: '' }).price).toMatch(/Use rupees/);
    const none = storePrice({ price_paise: null, cost_paise: null, set_by: null });
    expect(check({ price: '', cost: '20' }, size, none)).toEqual({});
  });

  it('sends paise, and leaves out what did not change', () => {
    const of = { size, here, all };
    expect(toSetPriceBody(input({ price: '32.50' }), of)).toEqual({
      store_id: 's1',
      version: 4,
      price_paise: 3250
    });
    expect(toSetPriceBody(input({ cost: '29' }), of)).toEqual({
      store_id: 's1',
      version: 4,
      cost_paise: 2900
    });
    expect(toSetPriceBody(input({ where: 'city', price: '32', note: ' Offer ' }), of)).toEqual({
      store_id: 's1',
      version: 4,
      also_store_ids: ['s2'],
      price_paise: 3200,
      note: 'Offer'
    });
  });

  it('undoes only what can be undone exactly', () => {
    const after = all.map((one) => ({ ...one, version: one.version + 1 }));
    const hand = storePrice({ set_by: 'hand', price_paise: 3100 }, whitefield);
    expect(undoSteps([here, hand], after)).toEqual({
      backToRule: ['s1'],
      setAgain: [
        {
          store_id: 's2',
          also_store_ids: [],
          version: 3,
          price_paise: 3100,
          confirm_unusual: true
        }
      ]
    });
    expect(undoSteps([storePrice({ price_paise: null })], after)).toBeNull();
  });

  it('puts the numbers in words', () => {
    expect(percentOff(3500, 3300)).toBe(5);
    expect(offText(3500, 3500)).toBe('Same as MRP');
    expect(offText(3500, 3499)).toBe('Less than 1% off MRP');
    expect(costText(3300, 2800)).toBe('₹5.00 above cost');
    expect(costText(2700, 2800)).toBe('₹1.00 below cost');
    expect(isUnusual(14200, 1420)).toBe(true);
    expect(isUnusual(200, 100)).toBe(false);
    expect(moveText(14200, 1420)).toBe('90% less than now');
    expect(changesText(all, 3200)).toBe('Changes 3 of 3 stores: 3 go down.');
    expect(setBy(storePrice({ set_by: 'hand' }))).toMatchObject({ hint: 'Rule gives ₹33.00' });
    expect(setBy(storePrice({ price_paise: null })).label).toBe('No price');
  });
});

describe('price rules', () => {
  const filled = { ...ruleToInput(priceRule()), percent: '12.5' };
  const problems = (change: object) => messages(ruleSchema.safeParse({ ...filled, ...change }));

  it('checks the percentage of each method', () => {
    expect(problems({})).toEqual({});
    expect(problems({ percent: '500' })).toEqual({});
    expect(problems({ percent: '500.01' }).percent).toMatch(/0 to 500/);
    expect(problems({ method: 'off_mrp', percent: '91' }).percent).toMatch(/0 to 90/);
    expect(problems({ percent: '1.234' }).percent).toBeDefined();
    expect(problems({ category: '' }).category).toBe('Pick a category');
    expect(problems({ appliesTo: 'brand', brand: null }).brand).toBe('Pick a brand');
  });

  it('sends the place and the target the way the backend wants them', () => {
    expect(toRuleBody(filled)).toEqual({
      applies_to: 'category',
      target_id: 'milk',
      scope_type: 'city',
      scope_id: 'blr',
      method: 'markup',
      percent: 12.5,
      rounding: 'nearest'
    });
    expect(toRuleBody({ ...filled, appliesTo: 'all', where: 'all' })).toMatchObject({
      target_id: null,
      scope_type: 'all',
      scope_id: null
    });
    expect(switchedBody(priceRule(), false)).toMatchObject({ active: false, percent: 12.5 });
  });

  it('describes a rule and what it changes', () => {
    expect(ruleTitle(priceRule())).toBe('Milk, Bengaluru');
    expect(priceText({ method: 'off_mrp', percent: 0 })).toBe('At MRP');
    expect(priceText({ method: 'markup', percent: 12.5 })).toBe('Buying cost + 12.5%');
    expect(previewLines(rulePreview({ go_down: 1, go_up: 0, prices: 20, below_cost: 2 }))).toEqual([
      '1 goes down. New orders pay the new price at once.',
      '12 prices are new: these products had no price.',
      '7 prices stay the same.',
      '6 prices set by hand stay as they are.',
      '2 prices would be below the buying cost.'
    ]);
    expect(givenUpText(rulePreview({ prices: 5, without_rule: 5 }))).toMatch(/set by hand/);
    expect(givenUpText(rulePreview({ prices: 0 }))).toMatch(/nothing changes/);
    expect(
      givenUpText(
        rulePreview({
          prices: 9,
          go_up: 4,
          go_down: 0,
          first_prices: 0,
          followed_by: ['All products']
        })
      )
    ).toBe('Its 9 prices then follow All products. 4 prices change now.');
  });

  it('limits vendors to whole percentages', () => {
    expect(limitSchema.safeParse({ category: 'milk', percent: '20' }).success).toBe(true);
    for (const percent of ['0', '91', '20.5', '']) {
      expect(limitSchema.safeParse({ category: 'milk', percent }).success, percent).toBe(false);
    }
  });
});

describe('price history', () => {
  // 21 December, 01:30 in India.
  const now = Date.parse('2026-12-20T20:00:00Z');
  const days = (range: 'today' | '7d' | '30d' | 'custom', from = '', to = '') =>
    daysOf({ range, from, to }, now);

  it('counts days in Indian time', () => {
    expect(days('today')).toEqual({ from: '2026-12-21' });
    expect(days('7d')).toEqual({});
    expect(days('30d')).toEqual({ from: '2026-11-22' });
    expect(days('custom', '2026-09-23', '2026-12-21')).toEqual({
      from: '2026-09-23',
      to: '2026-12-21'
    });
    expect(days('custom', '2026-09-22', '2026-12-21')).toHaveProperty('problem');
    expect(days('custom', '2026-12-21', '2026-12-20')).toHaveProperty('problem');
  });

  it('says who changed a price', () => {
    expect(changedBy(priceChange())).toBe('Ravi Kumar');
    expect(changedBy(priceChange({ source: 'mrp' }))).toBe('MRP ₹35.00');
    expect(changedBy(priceChange({ source: 'rule', rule_name: null, changed_by_name: null }))).toBe(
      'Deleted rule'
    );
    expect(moveOf(priceChange())).toBe('▼ down ₹1.00');
    expect(moveOf(priceChange({ old_price_paise: null }))).toBeNull();
  });
});

describe('price files', () => {
  it('needs three columns', () => {
    expect(columnsProblem({ columns: ['sku', 'store_code', 'selling_price', 'note'] })).toBeNull();
    expect(columnsProblem({ columns: ['sku', 'store_code'] })).toMatch(/selling_price is missing/);
    expect(columnsProblem({ columns: ['mrp'] })).toMatch(/store_code, sku, selling_price are/);
  });

  it('knows every state', () => {
    const started = { started_at: '2026-12-22T04:50:00Z' };
    const stopped = priceFile({
      status: 'stopped',
      ...started,
      counts: fileCounts({ change: 221, saved: 210 })
    });
    expect(currentStep(priceFile())).toBe(2);
    expect(currentStep(stopped)).toBe(3);
    expect(fileResult(stopped)).toBe('210 prices saved, 221 not');
    expect(fileMessage(priceFile({ status: 'running', ...started }))).toBeNull();
    expect(fileMessage(priceFile({ counts: fileCounts({ change: 0 }) }))?.title).toBe(
      'Nothing can be saved.'
    );
    const day = 24 * 3600 * 1000;
    expect(isCheckTooOld(priceFile(), Date.now() + day + 60_000)).toBe(true);
    expect(isCheckTooOld(priceFile(), Date.now() + day - 60_000)).toBe(false);
    expect(
      fileMessage(
        priceFile({
          status: 'done',
          ...started,
          counts: fileCounts({ change: 0, saved: 454, left_out: 0, left_out_lines: 0 })
        })
      )?.title
    ).toBe('All 454 prices are saved.');
  });

  describe('upload route', () => {
    afterEach(() => vi.unstubAllEnvs());
    const request = (file?: File) => {
      const body = new FormData();
      if (file) body.set('file', file);
      return new Request('http://localhost/api/pricing/price-files', { method: 'POST', body });
    };

    it('refuses a missing or wrong file before it asks the backend', async () => {
      const fetcher = vi.fn();
      expect((await uploadPriceFile(request(), fetcher)).status).toBe(400);
      const pdf = new File(['x'], 'prices.pdf');
      expect((await uploadPriceFile(request(pdf), fetcher)).status).toBe(400);
      expect(fetcher).not.toHaveBeenCalled();
    });
  });
});

describe('pricing permissions', () => {
  it('needs the scope "All cities" to decide a new MRP', () => {
    const permissions = ['catalog.products.edit', 'pricing.price-list.edit'];
    const inCity = pricingAbilities({ permissions, scopeLevel: 'city' });
    expect(inCity).toMatchObject({ canSetPrices: true, canDecideMrp: false, allCities: false });
    expect(pricingAbilities({ permissions, scopeLevel: 'platform' }).canDecideMrp).toBe(true);
    expect(pricingAbilities({ permissions, scopeLevel: 'city' }).canEditRules).toBe(false);
  });

  it('builds links that open one thing', () => {
    expect(pricesHref({ store: 'BLR-01', set: 'p1' })).toBe(
      '/dashboard/pricing?store=BLR-01&set=p1'
    );
    expect(priceHistoryHref('p1', 'BLR-01')).toBe('/dashboard/pricing/history?item=p1&at=BLR-01');
    expect(newRuleHref()).toBe('/dashboard/pricing/rules?rule=new');
  });
});
