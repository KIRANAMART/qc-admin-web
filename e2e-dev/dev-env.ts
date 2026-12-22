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

function readMailLog(): string {
  const cmd = process.env.E2E_MAIL_LOG_CMD ?? DEFAULT_MAIL_LOG_CMD;
  return execSync(cmd, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
}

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
