import { describe, expect, it } from 'vitest';
import {
  allAbilities,
  suspendedRow,
  suspension,
  threeLocations,
  vendorEvent,
  vendorLocation,
  vendorRow
} from '../test-utils';
import { attentionText, eventBy, eventText, licenceWarning, vendorsSummary } from './format';
import { closureText, groupHours, locationsSummary, statusLine } from './locations';
import { toMapArea } from './map-areas';
import { vendorAbilities, vendorTabs } from './permissions';

const NOW = Date.parse('2026-12-22T06:00:00Z');

describe('vendor texts', () => {
  it('warns about a licence from 30 days before its end, in Indian days', () => {
    expect(licenceWarning('2027-01-22', NOW)).toBeNull();
    expect(licenceWarning('2027-01-21', NOW)).toBe('Licence ends in 30 days');
    expect(licenceWarning('2026-12-23', NOW)).toBe('Licence ends in 1 day');
    expect(licenceWarning('2026-12-22', NOW)).toBe('Licence ends today');
    expect(licenceWarning('2026-12-20', NOW)).toBe('Licence ended 2 days ago');
  });

  it('has one line for each kind of attention', () => {
    const line = (over: Parameters<typeof vendorRow>[0]) => attentionText(vendorRow(over), NOW);
    expect(line({})).toBeNull();
    expect(attentionText(suspendedRow(), NOW)).toBe('Food safety, 22 Dec');
    expect(line({ attention: 'licence_ending', licence_ends_on: '2027-01-15' })).toBe(
      'Licence ends in 24 days'
    );
    expect(line({ attention: 'no_location' })).toBe('No location yet');
    expect(line({ attention: 'no_location_open' })).toBe('No location open');
    expect(line({ attention: 'some_locations_not_open', locations: { total: 2, open: 1 } })).toBe(
      '1 of 2 locations open'
    );
  });

  it('counts vendors for the footer', () => {
    expect(vendorsSummary(31, null)).toBe('31 vendors');
    expect(vendorsSummary(1, 'suspended')).toBe('1 suspended vendor');
  });

  it('describes staff and vendor changes', () => {
    expect(eventText(suspension)).toEqual({ title: 'Suspended', details: 'Food safety' });
    // A moved pin is one change, not two.
    const moved = vendorEvent({
      type: 'location_edited',
      changed_fields: ['latitude', 'longitude'],
      location_name: 'JP Nagar',
      by_vendor: true
    });
    expect(eventText(moved)).toEqual({ title: 'Location edited', details: 'JP Nagar: map pin' });
    expect(eventBy(moved)).toBe('by Sana Qureshi (vendor)');
  });
});

describe('vendor locations', () => {
  it('groups days with the same hours', () => {
    expect(groupHours(vendorLocation().hours!)).toEqual([
      { days: 'Mon to Sat', text: '07:00 to 22:00' },
      { days: 'Sun', text: '08:00 to 14:00' }
    ]);
    const day = (weekday: number, mode: 'all_day' | 'closed') => ({
      weekday,
      mode,
      opens_at: null,
      closes_at: null
    });
    expect(groupHours([1, 2, 3, 4, 5, 6, 7].map((n) => day(n, 'all_day')))).toEqual([
      { days: 'Every day', text: 'Open 24 hours' }
    ]);
    expect(
      groupHours([1, 2, 3, 4, 5, 6, 7].map((n) => day(n, n === 3 ? 'closed' : 'all_day'))).map(
        ({ days }) => days
      )
    ).toEqual(['Mon and Tue', 'Wed', 'Thu to Sun']);
  });

  it('says in one line what a location does now', () => {
    const [open, closed, setup] = threeLocations;
    expect(statusLine(open!, NOW)).toBe('Within its hours now');
    expect(statusLine(closed!, NOW)).toBe('Switched off by the vendor');
    expect(statusLine(setup!, NOW)).toBe('Needs hours, a radius and a delivery time');
    const holiday = { within_hours: false, opens_at: '2026-12-23T01:30:00Z', closure_name: 'Fair' };
    expect(statusLine(vendorLocation({ now: holiday }), NOW)).toBe(
      'Closed for Fair. Opens at 07:00 tomorrow'
    );
    expect(statusLine(vendorLocation({ status: null }), NOW)).toBeNull();
  });

  it('sums up locations and closed days', () => {
    expect(locationsSummary(threeLocations)).toBe('3 locations: 1 open, 1 closed, 1 in setup.');
    expect(locationsSummary([vendorLocation({ status: null })])).toBe('1 location.');
    expect(closureText(undefined)).toBe('None planned');
    expect(closureText({ name: 'Fair', starts_on: '2026-12-24', ends_on: '2026-12-26' })).toBe(
      '24 Dec to 26 Dec 2026, Fair'
    );
  });

  it('puts only locations with a radius on the map, and names the closed ones', () => {
    expect(threeLocations.map((one) => toMapArea(one)?.label)).toEqual([
      'Jayanagar 4th Block, 3 km',
      'JP Nagar, 2.5 km, closed',
      undefined
    ]);
  });
});

describe('vendor abilities', () => {
  it('follow the permissions and the scope', () => {
    const cityHead = vendorAbilities({
      scopeLevel: 'city',
      permissions: [
        'partners.vendors',
        'partners.vendors.edit',
        'partners.vendors.approve',
        'stores.cities.view'
      ]
    });
    expect(cityHead).toMatchObject({ canEdit: true, canSwitch: true, canFilterCities: false });
    expect(vendorAbilities({ scopeLevel: 'platform', permissions: ['*'] })).toEqual(allAbilities);
    expect(vendorTabs(cityHead).map((tab) => tab.label)).toEqual(['Profile', 'Staff']);
  });
});
