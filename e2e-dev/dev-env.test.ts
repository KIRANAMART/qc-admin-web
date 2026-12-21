import { describe, expect, it } from 'vitest';
import { decodeQuotedPrintable, lastResetLink } from './dev-env';

describe('reading the reset link from the mail log (KAN-170)', () => {
  it('undoes quoted-printable line breaks and =3D', () => {
    expect(decodeQuotedPrintable('https://admin.x/reset-password?token=3Dab=\ncd')).toBe(
      'https://admin.x/reset-password?token=abcd'
    );
  });

  it('returns the newest link, or null when there is none', () => {
    const log = [
      '[mail] <a href=3D"https://admin.x/reset-password?token=3Dold111">',
      '[mail] Reset password: https://admin.x/reset-password?token=3Dnew2=',
      '22 rest of line'
    ].join('\n');
    expect(lastResetLink(log)).toBe('https://admin.x/reset-password?token=new222');
    expect(lastResetLink('nothing here')).toBeNull();
  });
});
