import { describe, expect, it } from 'vitest';
import { bengaluru, store } from '../test-utils';
import { closeStoreSchema, toCloseBody } from './close-store';
import { emptyStore, storeSchema, storeToInput, TOO_FAR, toStoreBody } from './store';

const centreOf = (id: string) => (id === 'blr' ? bengaluru : null);
const valid = storeToInput(store());

function errors(input: object, savedPin?: { latitude: number; longitude: number }) {
  const result = storeSchema({ centreOf, savedPin }).safeParse({ ...valid, ...input });
  return Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [issue.path.join('.'), issue.message])
  );
}

describe('storeSchema (STR-W2.2)', () => {
  it('accepts a saved store and names every wrong field at once', () => {
    expect(errors({})).toEqual({});
    expect(
      errors({
        ...emptyStore,
        cityId: 'blr',
        name: 'W',
        type: 'franchise',
        pincode: '5600',
        phone: '12345',
        email: 'x@',
        latitude: '13.6288',
        longitude: '79.4192'
      })
    ).toEqual({
      name: 'Enter 2 to 60 letters',
      partner: 'Enter the legal name of the partner',
      buildingStreet: 'Enter the building and street',
      area: 'Enter the area',
      pincode: 'Use 6 digits',
      contactName: 'Enter a name',
      phone: 'Enter a 10 digit mobile',
      email: 'Enter a valid email',
      latitude: TOO_FAR
    });
  });

  it('name: letters, numbers and a few signs, with at least one letter', () => {
    for (const name of ['HSR Layout (Sector 2)', 'इंदिरानगर', "St. Mark's Road"]) {
      expect(errors({ name })).toEqual({});
    }
    for (const name of ['1234', '#1 Store', 'A/B']) expect(errors({ name })).toHaveProperty('name');
  });

  it('pin: within 50 km, but an unmoved pin and an unknown centre pass', () => {
    const far = { latitude: '13.6288', longitude: '79.4192' };
    expect(errors(far)).toEqual({ latitude: TOO_FAR });
    expect(errors(far, { latitude: 13.6288, longitude: 79.4192 })).toEqual({});
    expect(errors({ ...far, cityId: 'other' })).toEqual({});
  });

  it('body: +91 phone, lower-case email, no partner for a company', () => {
    const body = toStoreBody({ ...valid, partner: 'Old LLP', email: ' A@B.in ', landmark: ' ' });
    expect(body).toMatchObject({
      franchise_partner: null,
      landmark: null,
      contact_phone: '+919800000001',
      contact_email: 'a@b.in',
      latitude: 12.9719
    });
    expect(toStoreBody({ ...valid, type: 'franchise', partner: 'New LLP' })).toMatchObject({
      franchise_partner: 'New LLP'
    });
  });
});

describe('closeStoreSchema (STR-W2.3)', () => {
  it('needs a reason, and a note only for Other', () => {
    expect(closeStoreSchema.safeParse({ reason: '', note: '' }).success).toBe(false);
    expect(closeStoreSchema.safeParse({ reason: 'bad_weather', note: '' }).success).toBe(true);
    const other = closeStoreSchema.safeParse({ reason: 'other', note: '  ' });
    expect(other.error?.issues[0]?.path).toEqual(['note']);
    expect(toCloseBody({ reason: 'other', note: ' Strike ' })).toEqual({
      reason: 'other',
      note: 'Strike'
    });
  });
});
