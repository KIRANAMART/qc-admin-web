import { describe, expect, it } from 'vitest';
import { closedChange, closedStore, setupStore, store, storeRow, timings } from '../test-utils';
import { contactPhone, missingSetup, statusHint, storesSummary } from './format';
import { closesText, hoursSummary, openDialogText, opensText, switchText } from './opening-text';
import { storeAbilities } from './permissions';
import { storeTabs } from './tabs';

// 22 Dec 2026, 10:00 in India
const NOW = Date.parse('2026-12-22T04:30:00Z');

describe('store texts (KAN-264)', () => {
  it('says under the status what is missing or why it is closed', () => {
    const setup = { status: 'setup', closed: null } as const;
    expect(statusHint({ ...setup, setup: { service_area: false, timings: true } })).toBe(
      'Needs service area'
    );
    expect(statusHint({ ...setup, setup: { service_area: true, timings: false } })).toBe(
      'Needs timings'
    );
    expect(statusHint({ ...setup, setup: { service_area: true, timings: true } })).toBe(
      'Ready to open'
    );
    expect(statusHint(storeRow({ status: 'closed', closed: closedChange }))).toBe(
      'Power or equipment failure, 20 Dec, 18:40'
    );
    expect(statusHint(storeRow())).toBeNull();
    expect(missingSetup({ service_area: false, timings: false })).toBe(
      'a service area and timings'
    );
  });

  it('sums up the list only when the counts match the rows', () => {
    expect(storesSummary(6, { open: 3, closed: 1, setup: 2 })).toBe(
      '6 stores: 3 open, 1 closed, 2 in setup'
    );
    expect(storesSummary(1, { open: 1, closed: 0, setup: 0 })).toBe('1 store');
    expect(storesSummary(1, { open: 3, closed: 1, setup: 0 })).toBe('1 store');
  });

  it('writes the phone, and leaves a masked one alone', () => {
    expect(contactPhone(store())).toBe('+91 98000 00001');
    const masked = store({ contact_phone: '+91 98••• ••001', contact_masked: true });
    expect(contactPhone(masked)).toBe('+91 98••• ••001');
  });

  it('names the day in Indian time; midnight belongs to the day that ends', () => {
    expect(closesText('2026-12-22T18:30:00Z', NOW)).toBe('until 00:00 today');
    expect(closesText('2026-12-23T16:30:00Z', NOW)).toBe('until 22:00 tomorrow');
    expect(closesText(null, NOW)).toBe('all day, every day');
    expect(opensText('2026-12-23T00:30:00Z', NOW)).toBe('at 06:00 tomorrow');
    expect(opensText('2026-12-22T18:30:00Z', NOW)).toBe('at 00:00 tomorrow');
    expect(opensText('2026-12-26T00:30:00Z', NOW)).toMatch(/^at 06:00 Sat,? 26 Dec$/);
  });

  it('switch: every reason why customers can or cannot order', () => {
    const closed = { within_hours: false, closes_at: null, opens_at: '2026-12-23T00:30:00Z' };
    expect(switchText(store(), timings().now, NOW)).toEqual({
      title: 'Taking orders',
      text: 'Open now, until 00:00 today.'
    });
    expect(switchText(store(), timings(closed).now, NOW)).toEqual({
      title: 'Switched on, outside its timings',
      text: 'Opens at 06:00 tomorrow.'
    });
    expect(switchText(store(), timings({ ...closed, closure_name: 'Diwali' }).now, NOW).text).toBe(
      'Closed for Diwali. Opens at 06:00 tomorrow.'
    );
    const soon = store({ city: { id: 'pnq', name: 'Pune', status: 'coming_soon' } });
    expect(switchText(soon, timings().now, NOW).text).toMatch(/Pune is still Coming soon/);
    expect(switchText(setupStore(), undefined, NOW)).toEqual({
      title: 'Not open yet',
      text: 'Add a service area and timings, then switch it on.'
    });
    expect(switchText(closedStore(), undefined, NOW).text).toBe('Switch it on to open.');
    expect(openDialogText(timings(closed).now, NOW)).toBe(
      'It is outside its timings now. Customers can order from 06:00 tomorrow.'
    );
  });

  it('sums up the week', () => {
    const hours = timings().hours!;
    expect(hoursSummary(hours)).toBe('Every day 06:00 to 00:00');
    const sundayOff = hours.days.map((d) =>
      d.weekday === 7 ? { weekday: 7, mode: 'closed' as const, opens_at: null, closes_at: null } : d
    );
    expect(hoursSummary({ ...hours, days: sundayOff })).toBe('6 days a week, 06:00 to 00:00');
    const longFriday = hours.days.map((d) =>
      d.weekday === 5
        ? { weekday: 5, mode: 'all_day' as const, opens_at: null, closes_at: null }
        : d
    );
    expect(hoursSummary({ ...hours, days: longFriday })).toBe('7 days a week, hours vary');
    expect(hoursSummary(null)).toBe('No timings yet');
  });
});

describe('store access (KAN-264)', () => {
  const manager = ['stores.list', 'stores.list.view', 'stores.timings', 'stores.timings.edit'];

  it('a store manager switches but never adds, whatever the role holds', () => {
    const own = storeAbilities({ permissions: manager, scopeLevel: 'stores' });
    expect(own).toMatchObject({ canCreate: false, canEdit: false, canSwitch: true });
    const wide = storeAbilities({ permissions: ['stores.*'], scopeLevel: 'stores' });
    expect(wide).toMatchObject({ canCreate: false, canEdit: true, canListCities: false });
    const head = storeAbilities({ permissions: ['stores.*'], scopeLevel: 'city' });
    expect(head).toMatchObject({ canCreate: true, canListCities: true, allCities: false });
  });

  it('hides the tabs a role may not open', () => {
    const labels = (permissions: string[]) =>
      storeTabs(permissions, ['R1', 'R1-lite']).map((tab) => tab.label);
    expect(labels(['*'])).toEqual(['Overview', 'Service area', 'Timings', 'Capacity', 'Staff']);
    expect(labels(manager)).toEqual(['Overview', 'Timings']);
  });
});
