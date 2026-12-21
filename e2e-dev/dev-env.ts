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
  /** A second staff user whose password the reset test changes on every run. */
  resetEmail: () => required('E2E_RESET_EMAIL')
};

/** Default: the queued reset email is sent by the backend worker, MAIL_MAILER=log prints it. */
const DEFAULT_MAIL_LOG_CMD =
  'kubectl -n kiranamart-dev logs deploy/qc-backend-worker --since=5m --tail=2000';

/**
 * The log mailer writes the email in MIME "quoted-printable" form: long lines are cut with
 * "=" + newline and "=" itself becomes "=3D". Undo that so the link is in one piece.
 */
export function decodeQuotedPrintable(text: string): string {
  return text.replace(/=\r?\n/g, '').replace(/=3D/gi, '=');
}

/** The newest staff reset link in a piece of mail log, or null. */
export function lastResetLink(log: string): string | null {
  const links = decodeQuotedPrintable(log).match(
    /https?:\/\/[^\s"'<>]+\/reset-password\?token=[A-Za-z0-9]+/g
  );
  return links?.at(-1) ?? null;
}

/**
 * Waits for a reset link that wasn't in the log before (`seen`). E2E_RESET_LINK skips the log
 * (paste it from the inbox once Brevo sends real emails); E2E_MAIL_LOG_CMD replaces the command.
 */
export async function waitForResetLink(seen: string | null, timeoutMs = 60_000): Promise<string> {
  if (process.env.E2E_RESET_LINK) return process.env.E2E_RESET_LINK;
  const cmd = process.env.E2E_MAIL_LOG_CMD ?? DEFAULT_MAIL_LOG_CMD;
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    const link = lastResetLink(execSync(cmd, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }));
    if (link && link !== seen) return link;
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
  throw new Error(`No new reset link in the mail log after ${timeoutMs / 1000} s (${cmd}).`);
}

/** The newest link already in the log, so the test can tell the new one apart. */
export function currentResetLink(): string | null {
  if (process.env.E2E_RESET_LINK) return null;
  const cmd = process.env.E2E_MAIL_LOG_CMD ?? DEFAULT_MAIL_LOG_CMD;
  return lastResetLink(execSync(cmd, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }));
}
