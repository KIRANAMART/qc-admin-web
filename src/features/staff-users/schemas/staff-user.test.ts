import { describe, expect, it } from 'vitest';
import { deactivateSchema } from './staff-user-status';
import { staffUserSchema, staffUserToInput, toProfileBody } from './staff-user';

const valid = {
  name: 'Priya Sharma',
  email: 'Priya@KiranaMart.in',
  mobile: '9876543210',
  roleIds: ['r1']
};
const messages = (value: unknown) =>
  staffUserSchema.safeParse(value).error?.issues.map((issue) => issue.message) ?? [];

describe('staff user schema (IAM-W2.2)', () => {
  it('accepts a valid user', () => {
    expect(staffUserSchema.safeParse(valid).success).toBe(true);
  });

  it('uses the wireframe messages', () => {
    expect(messages({ ...valid, name: '' })).toContain('Enter the full name');
    expect(messages({ ...valid, name: 'P' })).toContain('Name must be 2-80 characters');
    expect(messages({ ...valid, email: '' })).toContain('Enter a work email');
    expect(messages({ ...valid, email: 'nope' })).toContain('Enter a valid email');
    expect(messages({ ...valid, mobile: '5876543210' })).toContain(
      'Enter a 10-digit mobile number starting 6-9'
    );
    expect(messages({ ...valid, roleIds: [] })).toContain('Pick at least one role');
  });

  it('builds the API body and reads a user back into the form', () => {
    const body = toProfileBody({ ...valid, name: ' Priya Sharma ' });
    expect(body).toEqual({
      name: 'Priya Sharma',
      email: 'priya@kiranamart.in',
      phone: '+919876543210'
    });
    expect(
      staffUserToInput({
        name: 'Priya',
        email: 'p@k.in',
        phone: '+919876543210',
        roles: [{ id: 'r1', code: 'city_head', name: 'City head' }]
      } as never)
    ).toEqual({ name: 'Priya', email: 'p@k.in', mobile: '9876543210', roleIds: ['r1'] });
  });

  it('needs a deactivate reason of at least 5 characters', () => {
    expect(deactivateSchema.safeParse({ reason: ' bye ' }).success).toBe(false);
    expect(deactivateSchema.safeParse({ reason: 'Left the company' }).success).toBe(true);
  });
});
