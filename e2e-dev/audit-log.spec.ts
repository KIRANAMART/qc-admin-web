// KAN-173 (IAM-I4): audit log end to end on dev.
// The super admin makes real IAM changes (wrong password, sign in, a staff user change, a role
// change) and the admin audit log shows them: the role change made while the page is open appears
// by itself within a minute (the first page refreshes every 30 s). Then it checks that no password,
// session token (the httpOnly cookies of this browser) or other secret is in any audit entry.
// Data: one staff user "Audit Trail" and one custom role "Audit Watchers", created on the first run
// and changed back and forth on later runs (nothing is ever deleted).
import { expect, test, type Page } from '@playwright/test';
import { devEnv } from './dev-env';

const AUDIT_USER = { name: 'Audit Trail', email: 'e2e-audit@kiranamart.test' };
const AUDIT_ROLE = 'Audit Watchers';
const SECRET_PATTERN =
  /qc[scv][ar]_[A-Za-z0-9_-]{16,}|\$2[aby]\$|\$argon2|eyJ[A-Za-z0-9_-]{8,}\.eyJ/;

async function signIn(page: Page, identifier: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email or mobile number').fill(identifier);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

/** Same-origin call through the admin BFF (the browser never holds the backend token). */
async function api<T>(page: Page, method: string, path: string, body?: unknown): Promise<T> {
  return page.evaluate(
    async ({ method, path, body }) => {
      const res = await fetch(`/api/backend/admin/v1${path}`, {
        method,
        headers: body === undefined ? undefined : { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${await res.text()}`);
      return res.status === 204 ? null : res.json();
    },
    { method, path, body }
  ) as Promise<T>;
}

interface Row {
  id: string;
  name: string;
  email?: string;
  permissions?: string[];
}

async function ensureAuditUser(page: Page): Promise<Row> {
  const list = await api<{ data: Row[] }>(page, 'GET', `/access/users?search=${AUDIT_USER.email}`);
  const found = list.data.find((row) => row.email === AUDIT_USER.email);
  if (found) return found;
  return (await api<{ data: Row }>(page, 'POST', '/access/users', AUDIT_USER)).data;
}

async function ensureAuditRole(page: Page): Promise<Row> {
  const list = await api<{ data: Row[] }>(page, 'GET', '/access/roles?per_page=100');
  const found = list.data.find((row) => row.name === AUDIT_ROLE);
  const id =
    found?.id ??
    (
      await api<{ data: Row }>(page, 'POST', '/access/roles', {
        name: AUDIT_ROLE,
        scope_level: 'platform',
        permissions: ['access.audit.view']
      })
    ).data.id;
  return (await api<{ data: Row }>(page, 'GET', `/access/roles/${id}`)).data;
}

/** The audit page's table row for one action label, newest first. */
const rowWith = (page: Page, label: string) =>
  page
    .getByRole('table', { name: 'Audit log' })
    .getByRole('row')
    .filter({ hasText: label })
    .first();

test.describe.serial('audit log on dev (KAN-173)', () => {
  test('IAM changes show in the audit log and no secret is stored', async ({ page, context }) => {
    test.setTimeout(150_000);
    const admin = devEnv.staff();
    const wrongPassword = `Wrong-${Date.now()}-Aa`;

    // 1. Sign-in events: one wrong password, then the real one.
    await signIn(page, admin.identifier, wrongPassword);
    await expect(page.getByText('Email or password is incorrect.')).toBeVisible();
    await signIn(page, admin.identifier, admin.password);
    await expect(page).toHaveURL(/\/dashboard\/overview$/);
    const me = (await api<{ data: { id: string } }>(page, 'GET', '/auth/me')).data;

    // 2. A staff user change (name flips between two values on each run).
    const user = await ensureAuditUser(page);
    const newName = user.name === AUDIT_USER.name ? `${AUDIT_USER.name}s` : AUDIT_USER.name;
    await api(page, 'PATCH', `/access/users/${user.id}`, {
      name: newName,
      email: AUDIT_USER.email
    });

    // 3. Open the audit log of this admin (default: last 7 days, newest first).
    await page.goto(`/dashboard/access/audit?actor=${me.id}`);
    await expect(rowWith(page, 'Signed in')).toBeVisible();
    await expect(rowWith(page, 'Updated').filter({ hasText: 'Staff user' })).toBeVisible();

    // 4. A role change made while the page stays open shows up by itself within a minute.
    const role = await ensureAuditRole(page);
    const permissions = role.permissions?.includes('access.users.view')
      ? ['access.audit.view']
      : ['access.audit.view', 'access.users.view'];
    await api(page, 'PATCH', `/access/roles/${role.id}`, {
      name: AUDIT_ROLE,
      scope_level: 'platform',
      permissions
    });
    const roleRow = rowWith(page, 'Updated').filter({ hasText: 'Role' });
    await expect(roleRow).toBeVisible({ timeout: 60_000 });

    // 5. Open the role change.
    await roleRow.getByRole('button').click();
    // The drawer shows the permission change and the admin's own browser as the device
    // (the admin web passes the browser's User-Agent and IP on to the backend).
    const drawer = page.getByRole('dialog');
    await expect(drawer.getByRole('rowheader', { name: 'Permissions' })).toBeVisible();
    await expect(drawer).toContainText('role.updated');
    await expect(drawer).toContainText('Chrome');
    await page.keyboard.press('Escape');

    // 6. The failed sign-in is there (no actor: filter by action instead of actor).
    await page.goto('/dashboard/access/audit?action=auth.login_failed');
    await expect(rowWith(page, 'Sign-in failed')).toBeVisible();

    // 7. No password, token or other secret in any entry the API returns for the last 7 days.
    const cookies = (await context.cookies())
      .filter((c) => c.httpOnly && c.value.length >= 16)
      .map((c) => c.value);
    expect(cookies.length).toBeGreaterThan(0);
    const dump = await page.evaluate(async () => {
      let text = '';
      let cursor = '';
      for (let i = 0; i < 20; i += 1) {
        const res = await fetch(`/api/backend/admin/v1/access/audit-log?per_page=100${cursor}`);
        const body = (await res.json()) as { meta: { next_cursor: string | null } };
        text += JSON.stringify(body);
        if (!body.meta.next_cursor) break;
        cursor = `&cursor=${encodeURIComponent(body.meta.next_cursor)}`;
      }
      return text;
    });
    expect(dump).toContain('auth.login');
    for (const secret of [wrongPassword, admin.password, ...cookies]) {
      expect(dump.includes(secret), 'a secret is stored in the audit log').toBe(false);
    }
    expect(dump).not.toMatch(SECRET_PATTERN);
  });
});
