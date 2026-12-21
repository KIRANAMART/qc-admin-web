import { describe, expect, it } from 'vitest';
import { loginSchema } from './login';

const valid = { identifier: '9876543210', password: 'any', remember: false };

describe('loginSchema', () => {
  it.each(['admin@kiranamart.local', '9876543210', '+919876543210'])('accepts %s', (identifier) => {
    expect(loginSchema.safeParse({ ...valid, identifier }).success).toBe(true);
  });

  it.each(['', 'not-an-email', '12345', '5876543210'])('rejects identifier %s', (identifier) => {
    expect(loginSchema.safeParse({ ...valid, identifier }).success).toBe(false);
  });

  it('needs a password but no minimum length', () => {
    const empty = loginSchema.safeParse({ ...valid, password: '' });
    expect(empty.success).toBe(false);
    expect(empty.error?.issues[0]?.message).toBe('Enter your password');
    expect(loginSchema.safeParse({ ...valid, password: 'x' }).success).toBe(true);
  });
});
