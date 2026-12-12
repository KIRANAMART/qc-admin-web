import { describe, expect, it } from 'vitest';
import { loginSchema } from './schemas';

describe('loginSchema', () => {
  it.each(['admin@kiranamart.local', '9876543210', '+919876543210'])('accepts %s', (identifier) => {
    expect(loginSchema.safeParse({ identifier, password: 'longenough' }).success).toBe(true);
  });

  it.each(['', 'not-an-email', '12345', '5876543210'])('rejects identifier %s', (identifier) => {
    expect(loginSchema.safeParse({ identifier, password: 'longenough' }).success).toBe(false);
  });

  it('rejects a short password', () => {
    expect(loginSchema.safeParse({ identifier: '9876543210', password: 'short' }).success).toBe(
      false
    );
  });
});
