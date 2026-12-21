import { describe, expect, it } from 'vitest';
import { forgotPasswordSchema } from './forgot-password';
import { passwordMeetsRules, resetPasswordSchema } from './reset-password';

describe('forgotPasswordSchema', () => {
  it('trims and lower-cases the email', () => {
    expect(forgotPasswordSchema.parse({ email: ' Anish@KiranaMart.in ' }).email).toBe(
      'anish@kiranamart.in'
    );
  });

  it.each([
    ['', 'Enter your work email'],
    ['anish@kiranamart', 'Enter a valid email address'],
    ['9876543210', 'Enter a valid email address']
  ])('rejects %j with %s', (email, message) => {
    const result = forgotPasswordSchema.safeParse({ email });
    expect(result.error?.issues[0]?.message).toBe(message);
  });
});

describe('resetPasswordSchema', () => {
  it.each(['kirana12', 'KIRANAMART12', 'kiranamart12', 'Kiranamarts'])(
    'rejects %s (rule failing)',
    (password) => {
      expect(passwordMeetsRules(password)).toBe(false);
    }
  );

  it('accepts a strong matching password', () => {
    const input = {
      token: 't',
      password: 'Kirana-Secret-1',
      passwordConfirmation: 'Kirana-Secret-1'
    };
    expect(resetPasswordSchema.safeParse(input).success).toBe(true);
  });

  it('reports a mismatch on the confirm field', () => {
    const result = resetPasswordSchema.safeParse({
      token: 't',
      password: 'Kirana-Secret-1',
      passwordConfirmation: 'Kirana-Secret-2'
    });
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ path: ['passwordConfirmation'], message: 'Passwords do not match' })
    ]);
  });
});
