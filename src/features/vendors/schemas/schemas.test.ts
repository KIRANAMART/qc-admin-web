import { describe, expect, it } from 'vitest';
import { vendor } from '../test-utils';
import { suspendVendorSchema, toSuspendBody } from './suspend-vendor';
import { toVendorBody, vendorSchema, vendorToInput, type VendorInput } from './vendor';

const messages = (over: Partial<VendorInput>) =>
  vendorSchema
    .safeParse({ ...vendorToInput(vendor()), ...over })
    .error?.issues.map((issue) => issue.message) ?? [];

describe('edit vendor', () => {
  it('sends back what it loaded', () => {
    const input = vendorToInput(vendor());
    expect(messages({})).toEqual([]);
    expect(toVendorBody(input)).toEqual({
      shop_name: 'Jayanagar Fresh',
      sells: ['grocery', 'dairy'],
      contact_phone: '+918000000012',
      contact_email: 'hello@example.test',
      delivery_mode: 'own_delivery'
    });
  });

  it('checks every field', () => {
    expect(messages({ shopName: ' J ' })).toEqual(['Enter 2 to 60 letters']);
    expect(messages({ sells: [] })).toEqual(['Pick at least one']);
    expect(messages({ phone: '80000' })).toEqual(['Enter a 10 digit number']);
    expect(messages({ phone: '0800000001' })).toEqual(['Enter a 10 digit number']);
    expect(messages({ email: 'hello@' })).toEqual(['Enter a full email address']);
  });
});

describe('suspend vendor', () => {
  it('needs a reason, and a note only for Other', () => {
    expect(suspendVendorSchema.safeParse({ reason: '', note: '' }).success).toBe(false);
    expect(suspendVendorSchema.safeParse({ reason: 'food_safety', note: '' }).success).toBe(true);
    expect(
      suspendVendorSchema.safeParse({ reason: 'other', note: '  ' }).error?.issues[0]?.message
    ).toBe('Write a note when the reason is Other');
    expect(toSuspendBody({ reason: 'other', note: ' Fight ' })).toEqual({
      reason: 'other',
      note: 'Fight'
    });
    expect(() => toSuspendBody({ reason: '', note: '' })).toThrow();
  });
});
