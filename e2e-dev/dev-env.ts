// Settings for the dev end-to-end test (KAN-170). Real credentials come only from the
// environment of the person running it, never from the repo.
import { execSync } from 'node:child_process';

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set. See e2e-dev/README.md for the accounts this test needs.`);
  }
  return value;
}

export const devEnv = {
  /** Staff user for login, refresh and logout (password never changes). */
  staff: () => ({
    identifier: required('E2E_STAFF_IDENTIFIER'),
    password: required('E2E_STAFF_PASSWORD')
  }),
  /** KAN-268: dev shows Google Maps; `fake` is only for a local run with MAP_PROVIDER=fake. */
  mapProvider: () => (process.env.E2E_MAP_PROVIDER === 'fake' ? 'fake' : 'google'),
  /** A second staff user whose password the reset test changes on every run. */
  resetEmail: () => required('E2E_RESET_EMAIL'),
  /**
   * KAN-172: one account per test role (made with identity:create-staff, same password for both).
   * The city head's scope is E2E_CITY_A; E2E_CITY_B is a city it must never see.
   */
  roles: () => {
    const password = required('E2E_ROLES_PASSWORD');
    return {
      cityHead: {
        identifier: process.env.E2E_CITY_HEAD_IDENTIFIER ?? 'e2e-city-head@kiranamart.test',
        password
      },
      support: {
        identifier: process.env.E2E_SUPPORT_IDENTIFIER ?? 'e2e-support@kiranamart.test',
        password
      },
      cityA: process.env.E2E_CITY_A ?? 'e2e-city-a',
      cityB: process.env.E2E_CITY_B ?? 'e2e-city-b'
    };
  }
};

/** KAN-322: the public API, where the test vendor registers. The admin web can't do that. */
export const VENDOR_API_URL =
  process.env.E2E_VENDOR_API_URL ?? 'https://api.130-210-93-66.sslip.io/vendor/v1';

/** KAN-269: the public API that answers "does a store deliver here?". */
export const CUSTOMER_API_URL =
  process.env.E2E_CUSTOMER_API_URL ?? 'https://api.130-210-93-66.sslip.io/customer/v1';

/** KAN-449: the shop, where customers must see a new price. */
export const SHOP_URL = process.env.E2E_SHOP_URL ?? 'https://shop.130-210-93-66.sslip.io';

/** SMS_DRIVER=log: the API pod writes every SMS to its log. */
const DEFAULT_SMS_LOG_CMD =
  'kubectl -n kiranamart-dev logs deploy/qc-backend-api --since=5m --tail=5000';

/** Default: queued emails (reset, invite) are sent by the backend worker, MAIL_MAILER=log prints them. */
const DEFAULT_MAIL_LOG_CMD =
  'kubectl -n kiranamart-dev logs deploy/qc-backend-worker --since=5m --tail=2000';

/**
 * The log mailer writes the email in MIME "quoted-printable" form: long lines are cut with
 * "=" + newline and "=" itself becomes "=3D". Undo that so the link is in one piece.
 */
export function decodeQuotedPrintable(text: string): string {
  return text.replace(/=\r?\n/g, '').replace(/=3D/gi, '=');
}

/** Pages the backend emails link to: reset = forgot password (KAN-170), set = invite (KAN-171). */
export type MailLinkPage = 'reset-password' | 'set-password';

/** The newest staff link to `page` in a piece of mail log, or null. */
export function lastMailLink(log: string, page: MailLinkPage): string | null {
  const links = decodeQuotedPrintable(log).match(
    new RegExp(`https?://[^\\s"'<>]+/${page}\\?token=[A-Za-z0-9]+`, 'g')
  );
  return links?.at(-1) ?? null;
}

/** The newest staff reset link in a piece of mail log, or null. */
export function lastResetLink(log: string): string | null {
  return lastMailLink(log, 'reset-password');
}

// Reset emails go to a real inbox, so the link can be pasted. Invites go to a new made-up
// address on every run, so they are always read from the mail log.
const LINK_OVERRIDE: Record<MailLinkPage, string | undefined> = {
  'reset-password': 'E2E_RESET_LINK',
  'set-password': undefined
};
const overrideFor = (page: MailLinkPage) => {
  const name = LINK_OVERRIDE[page];
  return name ? process.env[name] : undefined;
};

const run = (cmd: string) => execSync(cmd, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
const readMailLog = () => run(process.env.E2E_MAIL_LOG_CMD ?? DEFAULT_MAIL_LOG_CMD);
const readSmsLog = () => run(process.env.E2E_SMS_LOG_CMD ?? DEFAULT_SMS_LOG_CMD);

/** KAN-451: where `php artisan` of the backend runs. */
const DEFAULT_ARTISAN_CMD = 'kubectl -n kiranamart-dev exec deploy/qc-backend-api -- php artisan';

/** Runs PHP in the backend and answers what it wrote. Only for what no API can do yet. */
export function runArtisan(php: string): string {
  if (php.includes("'")) throw new Error('Use double quotes, the command is in single ones.');
  return run(`${process.env.E2E_ARTISAN_CMD ?? DEFAULT_ARTISAN_CMD} tinker --execute='${php}'`);
}

/** All SMS to this number (E.164) in a piece of log, oldest first. */
export function smsTo(log: string, phone: string): string[] {
  return (
    log
      .split('\n')
      .filter((line) => line.includes('SMS (log driver)') && line.includes(`"${phone}"`))
      // The log context is JSON, which writes "/" as "\/".
      .map((line) => line.replaceAll('\\/', '/'))
  );
}

/** All emails to this address in a piece of mail log, oldest first, each with its headers after "To:". */
export function mailsTo(log: string, address: string): string[] {
  return (
    decodeQuotedPrintable(log)
      .split(/^(?=.*\bTo: )/m)
      .filter((mail) => /^.*\bTo: (.*)/.exec(mail)?.[1]?.includes(address))
      // Up to the next log line: that can be an SMS with the same link.
      .map((mail) => mail.split(/^\[\d{4}-/m)[0]!)
  );
}

async function waitFor(
  what: string,
  read: () => string[],
  text: RegExp,
  timeoutMs = 60_000
): Promise<string> {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    const found = read().findLast((message) => message.search(text) >= 0);
    if (found) return found;
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  throw new Error(`No ${what} with ${text} in the log after ${timeoutMs / 1000} s.`);
}

/** The newest SMS to this number that has this text. E2E_SMS_LOG_CMD replaces the command. */
export const waitForSms = (phone: string, text: RegExp) =>
  waitFor(`SMS to ${phone}`, () => smsTo(readSmsLog(), phone), text);

/** The newest email to this address that has this text. E2E_MAIL_LOG_CMD replaces the command. */
export const waitForMail = (address: string, text: RegExp) =>
  waitFor(`email to ${address}`, () => mailsTo(readMailLog(), address), text);

/**
 * Waits for a link to `page` that wasn't in the log before (`seen`). E2E_RESET_LINK skips the log
 * for reset links (paste it from the inbox); E2E_MAIL_LOG_CMD replaces the command.
 */
export async function waitForMailLink(
  page: MailLinkPage,
  seen: string | null,
  timeoutMs = 60_000
): Promise<string> {
  const override = overrideFor(page);
  if (override) return override;
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    const link = lastMailLink(readMailLog(), page);
    if (link && link !== seen) return link;
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
  throw new Error(
    `No new ${page} link in the mail log after ${timeoutMs / 1000} s (${process.env.E2E_MAIL_LOG_CMD ?? DEFAULT_MAIL_LOG_CMD}).`
  );
}

/** The newest link to `page` already in the log, so the test can tell the new one apart. */
export function currentMailLink(page: MailLinkPage): string | null {
  if (overrideFor(page)) return null;
  return lastMailLink(readMailLog(), page);
}

export const waitForResetLink = (seen: string | null, timeoutMs?: number) =>
  waitForMailLink('reset-password', seen, timeoutMs);
export const currentResetLink = () => currentMailLink('reset-password');
