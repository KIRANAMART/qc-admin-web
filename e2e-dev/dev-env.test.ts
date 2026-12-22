import { describe, expect, it } from 'vitest';
import { decodeQuotedPrintable, lastMailLink, lastResetLink, mailsTo, smsTo } from './dev-env';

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

describe('reading the invite link from the mail log (KAN-171)', () => {
  it('finds set-password links separately from reset links', () => {
    const log = [
      '[mail] https://admin.x/set-password?token=3Dinvite1',
      '[mail] https://admin.x/reset-password?token=3Dreset1'
    ].join('\n');
    expect(lastMailLink(log, 'set-password')).toBe('https://admin.x/set-password?token=invite1');
    expect(lastMailLink(log, 'reset-password')).toBe('https://admin.x/reset-password?token=reset1');
    expect(lastMailLink('nothing', 'set-password')).toBeNull();
  });
});

describe('messages to one vendor in the log (KAN-322)', () => {
  const sms = (to: string, text: string) =>
    `[2026-12-22 10:00:00] dev.INFO: SMS (log driver) ${JSON.stringify({ to, message: text }).replaceAll('/', '\\/')}`;
  const mail = (to: string, text: string) =>
    `[2026-12-22 10:00:01] dev.DEBUG: From: KiranaMart <a@x.test>\nTo: ${to}\nSubject: Hello\n\n${text}\n`;

  it('finds the SMS to one number', () => {
    const log = [sms('+916000000001', 'one https://v.x/a'), sms('+916000000002', 'two')].join('\n');
    expect(smsTo(log, '+916000000001')).toHaveLength(1);
    expect(smsTo(log, '+916000000001')[0]).toContain('https://v.x/a');
  });

  it('finds the emails to one address, without the SMS that follow in the same log', () => {
    const log = [
      mail('a@x.test', 'first =\npart'),
      sms('+916000000001', 'https://v.x/set-password?token=abc'),
      mail('b@x.test', 'for b'),
      mail('a@x.test', 'second')
    ].join('\n');
    const mails = mailsTo(log, 'a@x.test');
    expect(mails).toHaveLength(2);
    expect(mails[0]).toContain('first part');
    expect(mails[0]).not.toContain('set-password');
    expect(mails[1]).toContain('second');
  });
});
